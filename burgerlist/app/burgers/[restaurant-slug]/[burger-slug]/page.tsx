import { notFound } from "next/navigation";
import Link from "next/link";
import { Lock } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { StarRating } from "@/components/star-rating";
import { ReviewCard } from "@/components/review-card";
import { ReviewForm } from "@/components/review-form";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { submitReview, voteHelpful } from "./actions";
import type { Metadata } from "next";

export const revalidate = 3600;

interface Props {
  params: Promise<{ "restaurant-slug": string; "burger-slug": string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("burgers")
    .select("name, restaurant:restaurants!inner(name, slug)")
    .eq("slug", p["burger-slug"])
    .eq("restaurants.slug", p["restaurant-slug"])
    .single();
  if (!data) return {};
  const restaurant = Array.isArray(data.restaurant) ? data.restaurant[0] : data.restaurant;
  return { title: `${data.name} at ${restaurant?.name} | Burgerlist` };
}

export default async function BurgerPage({ params }: Props) {
  const p = await params;
  const restaurantSlug = p["restaurant-slug"];
  const burgerSlug = p["burger-slug"];

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: burger } = await supabase
    .from("burgers")
    .select("id, name, slug, description, price_cents, avg_rating, review_count, is_secret_menu, restaurant:restaurants!inner(id, name, slug, city_id, city:cities(name, slug))")
    .eq("slug", burgerSlug)
    .eq("restaurants.slug", restaurantSlug)
    .single();

  if (!burger) notFound();

  const restaurant = Array.isArray(burger.restaurant) ? burger.restaurant[0] : burger.restaurant;
  const city = restaurant?.city ? (Array.isArray(restaurant.city) ? restaurant.city[0] : restaurant.city) : null;

  const { data: reviews } = await supabase
    .from("burger_reviews")
    .select("id, rating, body, secret_tip, helpful_count, created_at, user_id")
    .eq("burger_id", burger.id)
    .order("helpful_count", { ascending: false });

  const userReview = user ? reviews?.find((r) => r.user_id === user.id) : null;

  const { data: userVotes } = user
    ? await supabase.from("review_votes").select("review_id").eq("user_id", user.id)
    : { data: [] };

  const votedReviewIds = new Set((userVotes ?? []).map((v) => v.review_id));

  const price = burger.price_cents ? `$${(burger.price_cents / 100).toFixed(2)}` : null;

  const handleSubmitReview = async (data: { burgerId: string; rating: number; body: string; secretTip: string }) => {
    "use server";
    return submitReview({ ...data, restaurantSlug, burgerSlug });
  };

  const handleVote = async (reviewId: string) => {
    "use server";
    return voteHelpful(reviewId, restaurantSlug, burgerSlug);
  };

  return (
    <>
      <SiteHeader />
      <main className="max-w-4xl mx-auto px-4 py-10">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm text-muted-foreground mb-6 flex-wrap">
          {city && <><Link href={`/cities/${city.slug}`} className="hover:text-foreground">{city.name}</Link><span>/</span></>}
          {restaurant && <><Link href={`/restaurants/${restaurant.slug}`} className="hover:text-foreground">{restaurant.name}</Link><span>/</span></>}
          <span>{burger.name}</span>
        </div>

        <div className="mb-8">
          <div className="flex items-start gap-3 flex-wrap mb-3">
            <h1 className="text-3xl font-bold">{burger.name}</h1>
            {burger.is_secret_menu && (
              <Badge variant="outline" className="text-amber-600 border-amber-300 flex items-center gap-1 mt-1">
                <Lock className="h-3 w-3" />
                Secret menu
              </Badge>
            )}
          </div>
          {restaurant && (
            <p className="text-muted-foreground mb-2">
              at <Link href={`/restaurants/${restaurant.slug}`} className="hover:text-foreground underline">{restaurant.name}</Link>
            </p>
          )}
          <div className="flex items-center gap-3 mb-3">
            <StarRating rating={burger.avg_rating} size="lg" />
            <span className="font-semibold text-lg">
              {burger.avg_rating > 0 ? burger.avg_rating.toFixed(1) : "—"}
            </span>
            <span className="text-muted-foreground text-sm">
              {burger.review_count} review{burger.review_count !== 1 ? "s" : ""}
            </span>
            {price && <span className="text-muted-foreground font-medium">{price}</span>}
          </div>
          {burger.description && (
            <p className="text-muted-foreground">{burger.description}</p>
          )}
        </div>

        <Separator className="mb-8" />

        {/* Reviews */}
        <div>
          <h2 className="text-xl font-semibold mb-4">
            Reviews {reviews && reviews.length > 0 && `(${reviews.length})`}
          </h2>

          {/* Write a review */}
          {user && !userReview && (
            <div className="border rounded-lg p-5 mb-6">
              <h3 className="font-medium mb-4">Write a review</h3>
              <ReviewForm
                burgerId={burger.id}
                onSubmit={handleSubmitReview}
              />
            </div>
          )}
          {!user && (
            <div className="border rounded-lg p-5 mb-6 text-center text-muted-foreground">
              <Link href="/auth/login" className="text-foreground underline">Sign in</Link> to leave a review.
            </div>
          )}

          {reviews && reviews.length > 0 ? (
            <div className="divide-y">
              {reviews.map((review) => (
                <ReviewCard
                  key={review.id}
                  review={review}
                  currentUserId={user?.id}
                  reviewUserId={review.user_id}
                  onVote={handleVote}
                  hasVoted={votedReviewIds.has(review.id)}
                />
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground">No reviews yet. Be the first!</p>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
