# Supabase schema snapshot

Generated 2026-12-21 by `node scripts/snapshot-schema.mjs` from the live REST API.
Columns marked * are NOT NULL. Constraints, policies and triggers are not visible through this API.

## business_profiles

| Column | Type |
|---|---|
| id * | uuid |
| user_id * | uuid |
| restaurant_name | text |
| cuisine_type | text[] |
| address | text |
| role_at_restaurant | text |
| total_campaigns | integer |
| created_at | timestamp with time zone |
| brand_name | text |
| industry | text |
| logo_url | text |
| website_url | text |
| brand_values | text |

## campaign_feed

| Column | Type |
|---|---|
| id | uuid |
| business_id | uuid |
| content_types | text[] |
| description | text |
| occasion | text |
| compensation_type | text |
| compensation_details | text |
| creators_needed | integer |
| deadline | date |
| photo_urls | text[] |
| status | text |
| interested_count | integer |
| created_at | timestamp with time zone |
| title | text |
| reference_doc_url | text |
| reference_doc_name | text |
| brand_name | text |
| logo_url | text |

## campaigns

| Column | Type |
|---|---|
| id * | uuid |
| business_id * | uuid |
| content_types * | text[] |
| description * | text |
| occasion | text |
| compensation_type * | text |
| compensation_details | text |
| creators_needed | integer |
| deadline * | date |
| photo_urls | text[] |
| status | text |
| interested_count | integer |
| created_at | timestamp with time zone |
| title | text |
| reference_doc_url | text |
| reference_doc_name | text |
| coupon_code | text |

## coupons

| Column | Type |
|---|---|
| code * | text |
| discount * | integer |
| max_uses | integer |
| uses_count * | integer |
| expires_at | timestamp with time zone |
| created_at | timestamp with time zone |

## creator_profiles

| Column | Type |
|---|---|
| id * | uuid |
| user_id * | uuid |
| niches | text[] |
| rate_min | integer |
| rate_max | integer |
| radius_km | integer |
| portfolio_urls | text[] |
| availability | boolean |
| total_collabs | integer |
| avg_rating | numeric |
| created_at | timestamp with time zone |
| bio | text |
| profile_photo_url | text |
| languages | text[] |
| instagram_followers | integer |
| tiktok_handle | text |
| tiktok_followers | integer |
| youtube_handle | text |
| youtube_followers | integer |
| brand_categories | text[] |
| gallery_images | jsonb |
| instagram_handle | text |

## interested_creators

| Column | Type |
|---|---|
| campaign_id | uuid |
| creator_id | uuid |
| swiped_at | timestamp with time zone |
| pitch | text |
| name | text |
| city | text |
| avatar_url | text |
| profile_photo_url | text |
| bio | text |
| languages | text[] |
| brand_categories | text[] |
| instagram_handle | text |
| instagram_followers | integer |
| tiktok_handle | text |
| tiktok_followers | integer |
| youtube_handle | text |
| youtube_followers | integer |
| gallery_images | jsonb |

## match_reads

| Column | Type |
|---|---|
| match_id * | uuid |
| user_id * | uuid |
| last_read_at | timestamp with time zone |

## matches

| Column | Type |
|---|---|
| id * | uuid |
| campaign_id * | uuid |
| creator_id * | uuid |
| business_id * | uuid |
| status | text |
| delivery_url | text |
| created_at | timestamp with time zone |
| delivered_at | timestamp with time zone |
| creator_rating | smallint |
| business_rating | smallint |

## messages

| Column | Type |
|---|---|
| id * | uuid |
| match_id * | uuid |
| sender_id * | uuid |
| content * | text |
| created_at | timestamp with time zone |

## push_debug

| Column | Type |
|---|---|
| id * | uuid |
| user_id | uuid |
| platform | text |
| step | text |
| result | text |
| detail | text |
| created_at | timestamp with time zone |

## push_tokens

| Column | Type |
|---|---|
| user_id * | uuid |
| token * | text |
| updated_at | timestamp with time zone |

## reviews

| Column | Type |
|---|---|
| id * | uuid |
| match_id * | uuid |
| reviewer_id * | uuid |
| reviewee_id * | uuid |
| rating * | integer |
| comment | text |
| would_work_again | boolean |
| created_at | timestamp with time zone |

## swipes

| Column | Type |
|---|---|
| id * | uuid |
| creator_id * | uuid |
| campaign_id * | uuid |
| direction * | text |
| created_at | timestamp with time zone |
| pitch | text |

## users

| Column | Type |
|---|---|
| id * | uuid |
| role * | text |
| name * | text |
| email * | text |
| phone | text |
| instagram_handle | text |
| instagram_data | jsonb |
| location_lat | double precision |
| location_lng | double precision |
| city | text |
| avatar_url | text |
| created_at | timestamp with time zone |
| updated_at | timestamp with time zone |

## waitlist_entries

| Column | Type |
|---|---|
| id * | uuid |
| created_at * | timestamp with time zone |
| name * | text |
| email | text |
| phone | text |
| role * | text |
| instagram_handle | text |
| company_name | text |
| website_url | text |
| source * | text |
| user_agent | text |

## RPC functions

- `delete_user_data`
- `get_unread_counts`
- `increment_coupon_uses`
