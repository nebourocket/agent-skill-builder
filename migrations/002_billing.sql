create table billing (
  user_id text primary key references "user" ("id") on delete cascade,
  customer_id text not null unique,
  -- Stripeのサブスクリプションの状態の写し。正はStripe側
  status text,
  cancel_at timestamptz,
  updated_at timestamptz not null default now()
);
