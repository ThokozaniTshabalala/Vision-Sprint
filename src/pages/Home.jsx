import { Helmet } from 'react-helmet-async'
import Header from '../components/Header/Header';
import Hero from '../components/Hero/Hero';
import Banner from '../components/Banner/Banner';
import DeviceDesign from '../components/DeviceDesign/DeviceDesign';
import Services from '../components/Services/Services';
import FooterBanner from '../components/FooterBanner/FooterBanner'
import Footer from '../components/Footer/Footer';
import '../App.css'

function Home() {
  return (
    <div className="App"> 
      <Helmet>
        <title>Vision Sprint | Web, Mobile App &amp; Digital Product Development</title>
        <meta name="description" content="Vision Sprint designs and builds high-performance web and mobile applications, UI/UX experiences, and digital products for growing businesses." />
        <link rel="canonical" href="https://www.visionsprint.co.za/" />
        <meta property="og:title" content="Vision Sprint | Web, Mobile App &amp; Digital Product Development" />
        <meta property="og:description" content="High-performance web and mobile applications, UI/UX experiences, and digital products for growing businesses." />
        <meta property="og:url" content="https://www.visionsprint.co.za/" />
        <meta property="og:image" content="https://www.visionsprint.co.za/og-cover.png" />
        <script type="application/ld+json">
          {JSON.stringify({
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': 'Organization',
                '@id': 'https://www.visionsprint.co.za/#organization',
                name: 'Vision Sprint',
                url: 'https://www.visionsprint.co.za/',
                logo: 'https://www.visionsprint.co.za/vision_sprint_logo123.png',
                sameAs: [
                  'https://www.instagram.com/vision_sprint',
                  'https://web.facebook.com/profile.php?id=61583584334568',
                  'https://www.linkedin.com/company/vision-sprint/'
                ]
              },
              {
                '@type': 'ProfessionalService',
                '@id': 'https://www.visionsprint.co.za/#business',
                name: 'Vision Sprint',
                url: 'https://www.visionsprint.co.za/',
                areaServed: 'South Africa',
                description: 'Web, mobile app, UI/UX, and business analysis services.'
              },
              {
                '@type': 'WebSite',
                '@id': 'https://www.visionsprint.co.za/#website',
                url: 'https://www.visionsprint.co.za/',
                name: 'Vision Sprint',
                publisher: { '@id': 'https://www.visionsprint.co.za/#organization' }
              }
            ]
          })}
        </script>
      </Helmet>
      <div>
        <div className="white-gradient"/>
        <Banner />
        <Header/>
        <Hero />
        <DeviceDesign />
        <Services className="mb-0"/>
        <div className="mt-0">
          <FooterBanner />
        </div>
        <Footer />
      </div>
    </div>
  );
}

export default Home;

