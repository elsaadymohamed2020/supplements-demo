'use client';

import { Hero, Ticker } from '@/components/home/Hero';
import { AboutBrand, BestSellers, BoxSpotlight, Categories, ChallengesStrip, CommunityStrip, ContentTips, Goals, VerifyBand } from '@/components/home/Sections';

export default function Home() {
  return (
    <>
      <Hero />
      <Ticker />
      <Categories />
      <BestSellers />
      <Goals />
      <BoxSpotlight />
      <ChallengesStrip />
      <CommunityStrip />
      <AboutBrand />
      <ContentTips />
      <VerifyBand />
    </>
  );
}
