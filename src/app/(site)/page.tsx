'use client';

import { HeroStage } from '@/components/home/HeroStage';
import { Ticker } from '@/components/home/Hero';
import { AboutBrand, BoxSpotlight, Categories, ContentTips, Goals } from '@/components/home/Sections';
import { ProductRail, ScrollStory } from '@/components/home/Showcase';
import { Bento } from '@/components/home/Bento';

export default function Home() {
  return (
    <>
      <HeroStage />
      <Ticker />
      <Categories />
      <ProductRail />
      <ScrollStory />
      <Goals />
      <BoxSpotlight />
      <Bento />
      <AboutBrand />
      <ContentTips />
    </>
  );
}
