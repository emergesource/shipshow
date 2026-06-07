-- ============================================================
-- CITIES
-- ============================================================
create table cities (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  slug         text not null unique,
  state        text,
  country      text not null default 'US',
  lat          double precision,
  lng          double precision,
  population   integer,
  burger_count integer not null default 0,
  created_at   timestamptz default now()
);

create index idx_cities_slug on cities(slug);
create index idx_cities_burger_count on cities(burger_count desc);

alter table cities enable row level security;
create policy "Cities are publicly readable" on cities for select using (true);


-- ============================================================
-- RESTAURANTS
-- ============================================================
create table restaurants (
  id            uuid primary key default gen_random_uuid(),
  city_id       uuid not null references cities(id) on delete restrict,
  owner_id      uuid references auth.users(id) on delete set null,
  name          text not null,
  slug          text not null unique,
  address       text,
  lat           double precision,
  lng           double precision,
  phone         text,
  website       text,
  hours         jsonb default '{}'::jsonb,
  is_verified   boolean not null default false,
  avg_rating    numeric(3,2) not null default 0,
  review_count  integer not null default 0,
  burger_count  integer not null default 0,
  created_by    uuid references auth.users(id) on delete set null,
  created_at    timestamptz default now(),
  updated_at    timestamptz default now()
);

create index idx_restaurants_city_id    on restaurants(city_id);
create index idx_restaurants_slug       on restaurants(slug);
create index idx_restaurants_verified   on restaurants(is_verified) where is_verified = true;
create index idx_restaurants_avg_rating on restaurants(avg_rating desc);

alter table restaurants enable row level security;
create policy "Restaurants are publicly readable" on restaurants for select using (true);
create policy "Authenticated users can add restaurants" on restaurants for insert to authenticated with check (auth.uid() = created_by);
create policy "Owner can update their restaurant" on restaurants for update to authenticated using (auth.uid() = owner_id) with check (auth.uid() = owner_id);


-- ============================================================
-- RESTAURANT_VERIFICATIONS
-- ============================================================
create table restaurant_verifications (
  id                              uuid primary key default gen_random_uuid(),
  restaurant_id                   uuid not null unique references restaurants(id) on delete cascade,
  owner_id                        uuid not null references auth.users(id) on delete cascade,
  stripe_customer_id              text,
  stripe_subscription_id          text,
  subscription_status             text not null default 'inactive',
  subscription_current_period_end timestamptz,
  created_at                      timestamptz default now(),
  updated_at                      timestamptz default now()
);

create index idx_rv_stripe_customer on restaurant_verifications(stripe_customer_id);
create index idx_rv_owner on restaurant_verifications(owner_id);

alter table restaurant_verifications enable row level security;
create policy "Owner can read their verification" on restaurant_verifications for select to authenticated using (auth.uid() = owner_id);
create policy "Owner can insert their verification" on restaurant_verifications for insert to authenticated with check (auth.uid() = owner_id);
create policy "Owner can update their verification" on restaurant_verifications for update to authenticated using (auth.uid() = owner_id) with check (auth.uid() = owner_id);


-- ============================================================
-- BURGERS
-- ============================================================
create table burgers (
  id             uuid primary key default gen_random_uuid(),
  restaurant_id  uuid not null references restaurants(id) on delete cascade,
  name           text not null,
  slug           text not null,
  description    text,
  price_cents    integer,
  is_secret_menu boolean not null default false,
  avg_rating     numeric(3,2) not null default 0,
  review_count   integer not null default 0,
  created_by     uuid references auth.users(id) on delete set null,
  created_at     timestamptz default now(),
  updated_at     timestamptz default now(),
  unique (restaurant_id, slug)
);

create index idx_burgers_restaurant_id on burgers(restaurant_id);
create index idx_burgers_avg_rating    on burgers(avg_rating desc);
create index idx_burgers_secret        on burgers(is_secret_menu) where is_secret_menu = true;

alter table burgers enable row level security;
create policy "Burgers are publicly readable" on burgers for select using (true);
create policy "Authenticated users can add burgers" on burgers for insert to authenticated with check (auth.uid() = created_by);
create policy "Restaurant owner can update burgers" on burgers for update to authenticated
  using (restaurant_id in (select id from restaurants where owner_id = auth.uid()));
create policy "Restaurant owner can delete burgers" on burgers for delete to authenticated
  using (restaurant_id in (select id from restaurants where owner_id = auth.uid()));


-- ============================================================
-- BURGER_PHOTOS
-- ============================================================
create table burger_photos (
  id           uuid primary key default gen_random_uuid(),
  burger_id    uuid not null references burgers(id) on delete cascade,
  uploader_id  uuid not null references auth.users(id) on delete cascade,
  storage_path text not null,
  is_official  boolean not null default false,
  created_at   timestamptz default now()
);

create index idx_burger_photos_burger_id on burger_photos(burger_id);

alter table burger_photos enable row level security;
create policy "Photos are publicly readable" on burger_photos for select using (true);
create policy "Authenticated users can upload photos" on burger_photos for insert to authenticated with check (auth.uid() = uploader_id);
create policy "Uploader can delete their photos" on burger_photos for delete to authenticated using (auth.uid() = uploader_id);


-- ============================================================
-- BURGER_REVIEWS
-- ============================================================
create table burger_reviews (
  id            uuid primary key default gen_random_uuid(),
  burger_id     uuid not null references burgers(id) on delete cascade,
  user_id       uuid not null references auth.users(id) on delete cascade,
  rating        smallint not null check (rating between 1 and 5),
  body          text,
  secret_tip    text,
  helpful_count integer not null default 0,
  created_at    timestamptz default now(),
  updated_at    timestamptz default now(),
  unique (burger_id, user_id)
);

create index idx_reviews_burger_id     on burger_reviews(burger_id);
create index idx_reviews_user_id       on burger_reviews(user_id);
create index idx_reviews_helpful_count on burger_reviews(helpful_count desc);

alter table burger_reviews enable row level security;
create policy "Reviews are publicly readable" on burger_reviews for select using (true);
create policy "Users can write their own reviews" on burger_reviews for insert to authenticated with check (auth.uid() = user_id);
create policy "Users can update their own reviews" on burger_reviews for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete their own reviews" on burger_reviews for delete to authenticated using (auth.uid() = user_id);


-- ============================================================
-- REVIEW_VOTES
-- ============================================================
create table review_votes (
  review_id  uuid not null references burger_reviews(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (review_id, user_id)
);

alter table review_votes enable row level security;
create policy "Votes are publicly readable" on review_votes for select using (true);
create policy "Users can vote" on review_votes for insert to authenticated with check (auth.uid() = user_id);
create policy "Users can remove their vote" on review_votes for delete to authenticated using (auth.uid() = user_id);


-- ============================================================
-- TRIGGERS: denormalized counters
-- ============================================================

-- Update burger avg_rating and review_count after review changes
create or replace function update_burger_rating()
returns trigger language plpgsql as $$
declare
  v_burger_id uuid;
begin
  v_burger_id := coalesce(new.burger_id, old.burger_id);
  update burgers set
    avg_rating   = coalesce((select avg(rating)::numeric(3,2) from burger_reviews where burger_id = v_burger_id), 0),
    review_count = (select count(*) from burger_reviews where burger_id = v_burger_id),
    updated_at   = now()
  where id = v_burger_id;
  return coalesce(new, old);
end;
$$;

create trigger trg_burger_rating
after insert or update or delete on burger_reviews
for each row execute function update_burger_rating();


-- Update review helpful_count after vote changes
create or replace function update_helpful_count()
returns trigger language plpgsql as $$
declare
  v_review_id uuid;
begin
  v_review_id := coalesce(new.review_id, old.review_id);
  update burger_reviews set
    helpful_count = (select count(*) from review_votes where review_id = v_review_id)
  where id = v_review_id;
  return coalesce(new, old);
end;
$$;

create trigger trg_helpful_count
after insert or delete on review_votes
for each row execute function update_helpful_count();


-- Update restaurant burger_count after burger changes
create or replace function update_restaurant_burger_count()
returns trigger language plpgsql as $$
declare
  v_restaurant_id uuid;
begin
  v_restaurant_id := coalesce(new.restaurant_id, old.restaurant_id);
  update restaurants set
    burger_count = (select count(*) from burgers where restaurant_id = v_restaurant_id),
    updated_at   = now()
  where id = v_restaurant_id;
  return coalesce(new, old);
end;
$$;

create trigger trg_restaurant_burger_count
after insert or delete on burgers
for each row execute function update_restaurant_burger_count();


-- Update restaurant burger_count in cities when restaurants change
create or replace function update_city_burger_count()
returns trigger language plpgsql as $$
begin
  if tg_op = 'UPDATE' and old.burger_count = new.burger_count then
    return new;
  end if;
  update cities set
    burger_count = (select coalesce(sum(burger_count), 0) from restaurants where city_id = new.city_id)
  where id = new.city_id;
  return new;
end;
$$;

create trigger trg_city_burger_count
after update of burger_count on restaurants
for each row execute function update_city_burger_count();


-- Sync is_verified on restaurant when subscription_status changes
create or replace function sync_restaurant_verified()
returns trigger language plpgsql as $$
begin
  update restaurants set
    is_verified = (new.subscription_status = 'active'),
    updated_at  = now()
  where id = new.restaurant_id;
  return new;
end;
$$;

create trigger trg_sync_verified
after insert or update of subscription_status on restaurant_verifications
for each row execute function sync_restaurant_verified();


-- ============================================================
-- NEARBY RESTAURANTS RPC
-- ============================================================
create or replace function nearby_restaurants(
  p_lat double precision,
  p_lng double precision,
  p_radius_km double precision default 25
)
returns setof restaurants
language sql stable security definer as $$
  select *
  from restaurants
  where lat is not null and lng is not null
    and (
      6371 * acos(
        least(1, cos(radians(p_lat)) * cos(radians(lat)) *
        cos(radians(lng) - radians(p_lng)) +
        sin(radians(p_lat)) * sin(radians(lat)))
      )
    ) <= p_radius_km
  order by is_verified desc, avg_rating desc
  limit 50;
$$;

grant execute on function nearby_restaurants to anon, authenticated;


-- ============================================================
-- SEED: a few starter cities
-- ============================================================
insert into cities (name, slug, state, country, lat, lng) values
  ('New York',        'new-york',        'NY',  'US',  40.7128, -74.0060),
  ('Los Angeles',     'los-angeles',     'CA',  'US',  34.0522, -118.2437),
  ('Chicago',         'chicago',         'IL',  'US',  41.8781, -87.6298),
  ('Austin',          'austin',          'TX',  'US',  30.2672, -97.7431),
  ('Nashville',       'nashville',       'TN',  'US',  36.1627, -86.7816),
  ('San Francisco',   'san-francisco',   'CA',  'US',  37.7749, -122.4194),
  ('Miami',           'miami',           'FL',  'US',  25.7617, -80.1918),
  ('Seattle',         'seattle',         'WA',  'US',  47.6062, -122.3321),
  ('Denver',          'denver',          'CO',  'US',  39.7392, -104.9903),
  ('Portland',        'portland',        'OR',  'US',  45.5051, -122.6750),
  ('London',          'london',          null,  'UK',  51.5074,   -0.1278),
  ('Tokyo',           'tokyo',           null,  'JP',  35.6762,  139.6503),
  ('Sydney',          'sydney',          null,  'AU', -33.8688,  151.2093),
  ('Toronto',         'toronto',         null,  'CA',  43.6532,  -79.3832),
  ('Berlin',          'berlin',          null,  'DE',  52.5200,   13.4050)
on conflict (slug) do nothing;
