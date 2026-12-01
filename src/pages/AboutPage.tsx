import React, { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import AnimateOnScroll from "@/components/AnimateOnScroll";
import AboutSection from "../components/home/Aboutsectioninside";
import styled from "styled-components";
import SectionTitle from "@/components/SectionTitle";
import { contentApi } from "@/services/contentApi";
import { managementTeamImageUrl } from "@/lib/managementTeamImage";
import type { ManagementTeamMember } from "@/lib/types/ManagementTeam";

const AboutPage: React.FC = () => {
  const {
    data: managedTeam,
    isError: teamLoadError,
    error: teamError,
  } = useQuery({
    queryKey: ["management-team-public"],
    queryFn: async () => {
      const { data } = await contentApi.get("/cms/management-team/public");
      return data as ManagementTeamMember[];
    },
  });

  // Scroll to top on page load
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    if (teamLoadError) {
      console.error("Failed to load public management team", teamError);
    }
  }, [teamLoadError, teamError]);

  const teamMembers = managedTeam || [];

  return (
    <>
      {/* Hero Section */}
      <section
        className="pt-40 pb-36 bg-cover bg-center bg-no-repeat relative text-white"
        style={{
          backgroundImage: `url(/assets/images/about-banner.webp)`,
        }}
      >
        {/* Dark overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-darkblue/60 to-gray-900/90"></div>

        {/* Content */}
        <div className="relative w-full max-w-[1400px] mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="text-4xl md:text-5xl text-red-600 font-bold mb-6">
              About Us
            </h1>
            <p className="text-xl text-gray-300">
              Learn about our journey, our team, and our mission to provide
              exceptional educational consultancy for over 21 years.
            </p>
          </div>
        </div>
      </section>

      <style>{`
        .py-16 {
          padding-top: 0.5rem !important;
          padding-bottom: 4rem;
        }
      `}</style>

      {/* About Content */}
      <section className="py-16 md:py-24 bg-white">
        <div className="w-full max-w-[1400px] mx-auto px-4">
          <AboutSection />
        </div>
      </section>

      {/* Management Team Section */}
      <section className="py-16 md:py-24">
        <div className="w-full max-w-[1400px] mx-auto px-4">
          <SectionTitle title="Management Team" />
          <StyledTeamWrapper>
            <div className="main">
              {teamMembers.map((member) => {
                return (
                  <div
                    className="profile-card"
                    key={member.id}
                    data-aos="fade-up"
                    data-aos-anchor-placement="center-bottom"
                  >
                    <div className="img">
                      <img
                        src={managementTeamImageUrl(member.image)}
                        alt={member.name}
                        data-aos="flip-left"
                        data-aos-anchor-placement="center-bottom"
                        decoding="async"
                        loading="eager"
                      />
                    </div>
                    <div className="caption">
                      <h3
                        data-aos="fade-right"
                        data-aos-anchor-placement="center-bottom"
                      >
                        {member.name.toUpperCase()}
                      </h3>
                      <p
                        data-aos="fade-right"
                        data-aos-anchor-placement="center-bottom"
                      >
                        {member.designation.toUpperCase()}
                      </p>
                    </div>
                    <div className="extra-info">
                      {[member.department, member.experience, member.location]
                        .filter(Boolean)
                        .join(" · ")
                        .toUpperCase()}
                    </div>
                  </div>
                );
              })}
            </div>
          </StyledTeamWrapper>
        </div>
      </section>

      {/* Vision & Mission Section */}
      <section className="py-20 bg-white">
        <div className="w-full max-w-[1400px] mx-auto px-4">
          <div className="grid md:grid-cols-2 gap-10">
            {/* Vision */}
            <AnimateOnScroll>
              <div className="border border-gray-200 p-8 rounded-2xl shadow-md hover:shadow-lg transition-shadow duration-300 bg-white">
                <div className="flex items-center justify-center mb-6">
                  <div className="w-16 h-16 rounded-full bg-[#E6F0FF] flex items-center justify-center">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-8 w-8 text-[#0052CC]"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                      />
                    </svg>
                  </div>
                </div>
                <h3 className="text-2xl font-bold text-center text-[#0052CC]">
                  Our Vision
                </h3>
                <p className="text-center text-gray-700 mt-4 leading-relaxed">
                  To be the leading educational consultancy in India, recognized
                  for our integrity, personalized approach, and consistent
                  delivery of successful academic and career outcomes for our
                  students.
                </p>
              </div>
            </AnimateOnScroll>

            {/* Mission */}
            <AnimateOnScroll delay={200}>
              <div className="border border-gray-200 p-8 rounded-2xl shadow-md hover:shadow-lg transition-shadow duration-300 bg-white">
                <div className="flex items-center justify-center mb-6">
                  <div className="w-16 h-16 rounded-full bg-[#FFF8E1] flex items-center justify-center">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-8 w-8 text-[#FFC107]"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                      />
                    </svg>
                  </div>
                </div>
                <h3 className="text-2xl font-bold text-center text-[#FFC107]">
                  Our Mission
                </h3>
                <p className="text-center text-gray-700 mt-4 leading-relaxed">
                  To empower students with comprehensive guidance and supportive
                  resources that enable them to make informed decisions about
                  their educational and career paths, both in India and abroad.
                </p>
              </div>
            </AnimateOnScroll>
          </div>
        </div>
      </section>
    </>
  );
};

export default AboutPage;

/* =======================
   TEAM STYLES
======================= */
const StyledTeamWrapper = styled.div`
  .main {
    display: flex;
    justify-content: center;
    align-items: center;
    flex-wrap: wrap;
    gap: 50px 50px;
    padding: 10px;
  }

  .profile-card {
    position: relative;
    width: 100%;
    max-width: 260px;
    height: 355px;
    background: #fff;
    padding: 20px 20px 0px 20px;
    border-radius: 15px;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
    text-align: center;
    font-family: "Poppins", Arial, sans-serif;
    display: flex;
    flex-direction: column;
    transition: all 0.3s ease-in-out;
  }

  .profile-card:hover {
    transform: translateY(-10px);
    box-shadow: 0 16px 32px rgba(0, 0, 0, 0.3);
  }

  .img {
    width: 100%;
    height: 200px;
    position: relative;
    transform: translateY(-45px);
    margin-bottom: 15px;
  }

  .img img {
    width: 200px !important;
    height: 200px !important;
    border-radius: 15px;
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
    transition: transform 0.3s ease-in-out;
  }

  .profile-card:hover .img img {
    transform: scale(1.05);
  }

  .caption {
    transform: translateY(-45px);
  }

  .caption h3 {
    font-size: clamp(0.9rem, 2.5vw, 1.2rem);
    color: #333;
    margin: 0;
  }

  .caption p {
    font-size: clamp(0.9rem, 2vw, 1rem);
    color: rgb(243, 35, 8);
    margin: 5px 0;
  }

  .extra-info {
    font-size: clamp(0.7rem, 2vw, 1rem);
    color: #555;
    transform: translateY(-45px);
  }

  @media (max-width: 460px) {
    .profile-card {
      max-width: 250px;
      height: 320px;
    }
    .img img {
      width: 180px !important;
      height: 180px !important;
    }
  }
`;
