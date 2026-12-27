create table college (id int primary key, data jsonb not null default '{"depts":[]}', ver int not null default 0);
insert into college (id) select generate_series(1,16);
alter table college enable row level security;
create policy "read" on college for select to anon using (true);
create policy "save" on college for update to anon using (true) with check (true);
grant select, update on college to anon;
