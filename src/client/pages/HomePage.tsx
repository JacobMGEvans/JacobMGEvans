import type { FC } from 'react';
import { BackgroundElements } from '../components/background';
import { Header } from '../components/header';
import { Hero } from '../components/hero';
import { AboutSection } from '../components/about';
import { TelemetrySection } from '../components/Telemetry';
import { OssSection } from '../components/OpenSource';
import { OutdoorSection } from '../components/outdoor';
import { Footer } from '../components/footer';

export interface HomePageProps {
  readme?: string;
}

const HomePage: FC<HomePageProps> = ({ readme }) => {
  return (
    <>
      <BackgroundElements />
      <Header />

      <main>
        <Hero />
        <AboutSection />
        <TelemetrySection />
        <OssSection />
        <OutdoorSection />

        {readme ? (
          <section
            id="readme"
            className="content-section max-w-4xl mx-auto my-12 p-8 rounded-md shadow-lg animate-fade-in"
            dangerouslySetInnerHTML={{ __html: readme }}
          />
        ) : null}
      </main>

      <Footer />
    </>
  );
};

export default HomePage;
