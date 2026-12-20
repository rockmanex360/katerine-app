"use client";

import { useApi } from "@/lib/useApi";
import { getCompanyProfile } from "@/lib/api/companyProfile";
import { getTestimonials } from "@/lib/api/testimonials";
import { PageLoading, PageError } from "@/components/ui/PageState";
import { Hero } from "@/components/landing/Hero";
import { Benefits } from "@/components/landing/Benefits";
import { InfoBar } from "@/components/landing/InfoBar";
import { Testimonials } from "@/components/landing/Testimonials";
import { FinalCta } from "@/components/landing/FinalCta";

export default function Home() {
  const { data: profile, loading: profileLoading, error: profileError } = useApi(
    getCompanyProfile,
  );
  const { data: testimonials } = useApi(getTestimonials);

  if (profileLoading) return <PageLoading />;
  if (profileError || !profile) {
    return <PageError message="Couldn't load the Katerine landing page. Try refreshing." />;
  }

  return (
    <div className="mx-auto max-w-[1160px]">
      <Hero profile={profile} />
      <Benefits benefits={profile.benefits} />
      <InfoBar profile={profile} />
      <Testimonials testimonials={testimonials ?? []} />
      <FinalCta />
    </div>
  );
}
