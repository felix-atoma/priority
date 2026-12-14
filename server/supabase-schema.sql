-- Run this once in the Supabase SQL Editor before deploying the application.
create table if not exists public.enquiries (
  id text primary key,
  name text not null,
  email text not null,
  phone text not null default '',
  interest text not null,
  message text not null,
  "createdAt" text not null,
  status text not null check (status in ('NEW', 'CONTACTED', 'CLOSED')),
  "resumeFile" text
);

alter table public.enquiries enable row level security;
