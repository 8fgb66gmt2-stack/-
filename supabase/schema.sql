-- WARACIA BOARD / Supabase schema
-- Supabase SQL Editor でこのファイル全体を実行してください。
-- 事前に Authentication > Providers で Anonymous Sign-Ins を有効化します。
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.boards (
  id text primary key,
  name text not null,
  badge text not null,
  description text not null,
  sort_order integer not null default 0,
  is_active boolean not null default true
);

insert into public.boards(id,name,badge,description,sort_order) values
('continent-chat','大陸雑談板','日常・全般','天気、食糧事情、街道の噂から深夜の雑談まで。',1),
('academy-life','学院生活板','ヴランシュ学院等','課題、魔導陣実技、寮生活、教授の癖、食堂の話。',2),
('myth-history','神話・歴史板','伝承・考察','創世神話、死神や悪魔の伝承、古文書解釈。',3),
('politics-diplomacy','政治・外交板','皇室・国家','各国政策、式典、外交動向について語る板。',4),
('medicine-research','医療・研究板','医学・魔導工学','二十五年の寿命、リヴァイバー研究、魔導工学。',5),
('creation-arts','創作・芸術板','音楽・絵・文芸','魔導ボカロ、絵画、小説、音楽、創作相談。',6),
('love-counsel','恋愛相談板','人間模様','片想い、すれ違い、限られた時間の中の想い。',7),
('mystery-sorcery','怪異・魔術板','未確認・術式','怪異の目撃談、不安定な回路、術式の注意喚起。',8),
('waracia-ops','WARACIA運営板','回線・仕様','通信遅延、Wphonの不具合、運営への質問。',9)
on conflict(id) do update set name=excluded.name,badge=excluded.badge,description=excluded.description,sort_order=excluded.sort_order;

create table if not exists public.threads (
  id uuid primary key default gen_random_uuid(),
  board_id text not null references public.boards(id),
  author_id uuid,
  author_daily_id text not null default 'ARCHIVE',
  title text not null check (char_length(title) between 1 and 120),
  summary text not null default '',
  reply_count integer not null default 0,
  is_locked boolean not null default false,
  is_deleted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.threads(id) on delete cascade,
  post_number integer not null,
  author_id uuid,
  author_daily_id text not null default 'ARCHIVE',
  body text not null check (char_length(body) between 1 and 5000),
  is_deleted boolean not null default false,
  created_at timestamptz not null default now(),
  unique(thread_id,post_number)
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  target_type text not null check (target_type in ('thread','post')),
  target_id uuid not null,
  reporter_id uuid not null,
  reason text not null check (char_length(reason) between 3 and 1000),
  created_at timestamptz not null default now()
);

create index if not exists threads_board_updated_idx on public.threads(board_id,updated_at desc) where is_deleted=false;
create index if not exists threads_reply_count_idx on public.threads(reply_count desc) where is_deleted=false;
create index if not exists posts_thread_number_idx on public.posts(thread_id,post_number) where is_deleted=false;
create index if not exists reports_created_idx on public.reports(created_at desc);

create or replace function public.get_daily_id()
returns text language sql stable security invoker
set search_path = public, extensions
as $$
  select 'ID:' || upper(substr(encode(extensions.digest(auth.uid()::text || ':' || current_date::text,'sha256'),'hex'),1,6))
  where auth.uid() is not null;
$$;

create or replace function public.set_author_daily_id()
returns trigger language plpgsql security invoker
set search_path = public, extensions
as $$
begin
  if auth.uid() is not null then
    new.author_id := auth.uid();
    new.author_daily_id := public.get_daily_id();
  end if;
  return new;
end;
$$;

drop trigger if exists threads_set_daily_id on public.threads;
create trigger threads_set_daily_id before insert on public.threads
for each row execute function public.set_author_daily_id();
drop trigger if exists posts_set_daily_id on public.posts;
create trigger posts_set_daily_id before insert on public.posts
for each row execute function public.set_author_daily_id();

create or replace function public.update_thread_activity()
returns trigger language plpgsql security definer
set search_path = public
as $$
begin
  update public.threads
  set reply_count = reply_count + 1, updated_at = new.created_at
  where id = new.thread_id;
  return new;
end;
$$;
drop trigger if exists posts_update_thread_activity on public.posts;
create trigger posts_update_thread_activity after insert on public.posts
for each row execute function public.update_thread_activity();

create or replace function public.enforce_post_rate_limit()
returns trigger language plpgsql security definer
set search_path = public
as $$
declare recent_count integer;
begin
  -- SQL Editor からの初期データ投入では auth.uid() が null になるため、ここでは制限を適用しない。
  -- アプリからの投稿は create_thread / create_reply が auth.uid() を必須としている。
  if auth.uid() is null then return new; end if;
  select count(*) into recent_count from public.posts
  where author_id=auth.uid() and created_at > now()-interval '1 minute';
  if recent_count >= 8 then raise exception '投稿が多すぎます。少し待ってから再試行してください。'; end if;
  return new;
end;
$$;
drop trigger if exists posts_rate_limit on public.posts;
create trigger posts_rate_limit before insert on public.posts
for each row execute function public.enforce_post_rate_limit();

create or replace function public.create_thread(p_board_id text,p_title text,p_body text)
returns uuid language plpgsql security definer
set search_path = public
as $$
declare new_thread_id uuid;
begin
  if auth.uid() is null then raise exception 'Anonymous session required'; end if;
  if char_length(trim(p_title)) not between 1 and 120 then raise exception 'タイトルは1〜120文字で入力してください'; end if;
  if char_length(trim(p_body)) not between 1 and 5000 then raise exception '本文は1〜5000文字で入力してください'; end if;
  if not exists(select 1 from public.boards where id=p_board_id and is_active=true) then raise exception '板が見つかりません'; end if;
  insert into public.threads(board_id,author_id,title,summary)
  values(p_board_id,auth.uid(),trim(p_title),left(trim(p_body),180))
  returning id into new_thread_id;
  insert into public.posts(thread_id,post_number,author_id,body)
  values(new_thread_id,1,auth.uid(),trim(p_body));
  return new_thread_id;
end;
$$;

create or replace function public.create_reply(p_thread_id uuid,p_body text)
returns uuid language plpgsql security definer
set search_path = public
as $$
declare next_number integer; new_post_id uuid;
begin
  if auth.uid() is null then raise exception 'Anonymous session required'; end if;
  if char_length(trim(p_body)) not between 1 and 5000 then raise exception '本文は1〜5000文字で入力してください'; end if;
  perform 1 from public.threads where id=p_thread_id and is_deleted=false and is_locked=false for update;
  if not found then raise exception 'スレッドが存在しないか、ロックされています'; end if;
  select coalesce(max(post_number),0)+1 into next_number from public.posts where thread_id=p_thread_id;
  insert into public.posts(thread_id,post_number,author_id,body)
  values(p_thread_id,next_number,auth.uid(),trim(p_body))
  returning id into new_post_id;
  return new_post_id;
end;
$$;

alter table public.boards enable row level security;
alter table public.threads enable row level security;
alter table public.posts enable row level security;
alter table public.reports enable row level security;

drop policy if exists "boards are public" on public.boards;
create policy "boards are public" on public.boards for select using (is_active=true);
drop policy if exists "public can read threads" on public.threads;
create policy "public can read threads" on public.threads for select using (is_deleted=false);
drop policy if exists "public can read posts" on public.posts;
create policy "public can read posts" on public.posts for select using (is_deleted=false);
drop policy if exists "authenticated users can report" on public.reports;
create policy "authenticated users can report" on public.reports for insert to authenticated with check (reporter_id=auth.uid());

grant select on public.boards,public.threads,public.posts to anon,authenticated;
grant insert on public.reports to authenticated;
grant execute on function public.get_daily_id() to authenticated;
grant execute on function public.create_thread(text,text,text) to authenticated;
grant execute on function public.create_reply(uuid,text) to authenticated;

create or replace function public.report_content(p_target_type text,p_target_id uuid,p_reason text)
returns uuid language plpgsql security definer
set search_path = public
as $report$
declare report_id uuid;
begin
  if auth.uid() is null then raise exception 'Anonymous session required'; end if;
  if p_target_type not in ('thread','post') then raise exception '通報対象が不正です'; end if;
  if char_length(trim(p_reason)) not between 3 and 1000 then raise exception '通報理由は3〜1000文字で入力してください'; end if;
  if p_target_type='thread' and not exists(select 1 from public.threads where id=p_target_id) then raise exception 'スレッドが見つかりません'; end if;
  if p_target_type='post' and not exists(select 1 from public.posts where id=p_target_id) then raise exception '投稿が見つかりません'; end if;
  insert into public.reports(target_type,target_id,reporter_id,reason)
  values(p_target_type,p_target_id,auth.uid(),trim(p_reason)) returning id into report_id;
  return report_id;
end;
$report$;
grant execute on function public.report_content(text,uuid,text) to authenticated;

-- 初期サンプルスレッド（履歴資料として表示するサンプル。実投稿ではありません）
do $$
declare t uuid;
begin
  if not exists(select 1 from public.threads where title='【神話考察】はじまりの悪魔とユエン様の伝承について真面目に語ろう【棺の間】') then
    insert into public.threads(board_id,title,summary,reply_count)
    values('myth-history','【神話考察】はじまりの悪魔とユエン様の伝承について真面目に語ろう【棺の間】','神話と伝承をめぐる考察から、やがて大陸中に広まる構文が生まれた記録。',0)
    returning id into t;
    insert into public.posts(thread_id,post_number,author_daily_id,body) values
    (t,1,'ARCHIVE','現人神協会の伝承やヴランシュ皇城地下6階の【棺の間】の話、設定が重すぎて毎回読み込むのに気合いが入るよな。'),
    (t,2,'ARCHIVE','創世の女神と結婚した死神が、女神の火刑を経て封印される――という流れ、悲劇性が極まってる。'),
    (t,3,'ARCHIVE','告げられた絶望の予言、その運命。嗚呼、されど当方は我が愛しい女神を――'),
    (t,4,'ARCHIVE','そんな事ないだろ！！ どう見たって死神だろ！！ 我と結婚したとされる女神と幸せに暮らしてそうだろ！！ 愛した女神は火刑に処されてそうだろ！！ もう我は！！ ___会えないだろ！！！！'),
    (t,5,'ARCHIVE','もう我は！！ ___試験勉強が終わらないだろ！！！！'),
    (t,6,'ARCHIVE','待て、今の一文だけ切り取ると完全に別の意味になるぞ。'),
    (t,7,'ARCHIVE','もう我は！！ ___明日の講義に出たくないだろ！！！！'),
    (t,8,'ARCHIVE','………愉しそうな事をしているね、おまえたち。'),
    (t,9,'ARCHIVE','…………え？'),
    (t,10,'ARCHIVE','待って待って待って'),
    (t,11,'ARCHIVE','本人確認を求めるべきか、まず敬意を払うべきか'),
    (t,12,'ARCHIVE','おまえら全員、今すぐ姿勢を正せ'),
    (t,13,'ARCHIVE','例の構文の発祥スレに本人が来ることある？？？？'),
    (t,14,'ARCHIVE','ユエン様、あの投稿は決して悪意があったわけではなく……'),
    (t,15,'ARCHIVE','弁明するな！！！！ 余計に面白くなる！！！！');
  end if;
end $$;
