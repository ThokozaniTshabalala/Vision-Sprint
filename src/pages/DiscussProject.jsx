import React from 'react';
import { Helmet } from 'react-helmet-async';
import Banner from '../components/Banner/Banner';
import Header from '../components/Header/Header';
import ProjectDiscussion from '../components/ProjectDiscussion/ProjectDiscussion';
import Footer from '../components/Footer/Footer';
import '../App.css';

const DiscussProject = () => {
  return (
    <div className="App">
      <Helmet>
        <title>Discuss Your Project | Vision Sprint</title>
        <meta name="description" content="Tell Vision Sprint about your web, mobile app, UI/UX, or business analysis project and request a consultation." />
        <link rel="canonical" href="https://www.visionsprint.co.za/discuss-project" />
        <meta property="og:title" content="Discuss Your Project | Vision Sprint" />
        <meta property="og:description" content="Request a consultation for web development, mobile apps, UI/UX design, or business analysis." />
        <meta property="og:url" content="https://www.visionsprint.co.za/discuss-project" />
        <meta property="og:image" content="https://www.visionsprint.co.za/og-cover.png" />
      </Helmet>
      <div>
        <div className="white-gradient"/>
        <Banner />
        <Header />
        <ProjectDiscussion />
        <Footer />
      </div>
    </div>
  );
};

export default DiscussProject;

