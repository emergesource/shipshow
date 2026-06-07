import Link from "next/link";
import { ShieldCheck, BarChart2, Star, ImageIcon } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";

interface VerifyCtaProps {
  restaurantId: string;
  restaurantName: string;
}

export function VerifyCta({ restaurantId, restaurantName }: VerifyCtaProps) {
  return (
    <Card className="border-amber-200 bg-amber-50/50 dark:bg-amber-900/10 dark:border-amber-800">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-amber-500" />
          Get {restaurantName} Verified
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground">
          Verified restaurants get priority placement in city rankings, a badge on every listing, and access to your owner dashboard.
        </p>
        <ul className="space-y-1.5 text-sm">
          {[
            { icon: Star, text: "Priority ranking in city pages" },
            { icon: ImageIcon, text: "Upload official photos" },
            { icon: BarChart2, text: "Review analytics dashboard" },
          ].map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-2 text-muted-foreground">
              <Icon className="h-3.5 w-3.5 text-amber-500 shrink-0" />
              {text}
            </li>
          ))}
        </ul>
        <Button asChild className="w-full bg-amber-500 hover:bg-amber-600 text-white">
          <Link href={`/verify?restaurant=${restaurantId}`}>
            Get Verified — $29/mo
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}
