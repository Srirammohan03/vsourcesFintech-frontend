import { memo } from "react";
import type { GalleryGroup } from "@/lib/types/Gallery";
import { contentImageUrl } from "@/services/contentApi";

type StudentSuccessProps = {
  groups: GalleryGroup[];
};

function TopOverlay({ text }: { text: string }) {
  const match = text.match(/^(.*?)\s+(OF\s+.+)$/i);
  if (!match) return <h2>{text}</h2>;
  return (
    <>
      <h2>{match[1]}</h2>
      <p>{match[2]}</p>
    </>
  );
}

function BottomOverlay({ text }: { text: string }) {
  const match = text.match(/^(.*?)\s+(\d[\d,]*\+?)(?:\s+(.*))?$/);
  if (!match) return <h2>{text}</h2>;
  return (
    <>
      <h2>
        {match[1]} <span>{match[2]}</span>
      </h2>
      {match[3] && <p>{match[3]}</p>}
    </>
  );
}

function StudentSuccess({ groups }: StudentSuccessProps) {
  const publishedGroups = groups.filter((group) => group.images.length > 0);
  if (publishedGroups.length === 0) return null;

  return (
    <section className="student-wall-section">
      {publishedGroups.map((group) => (
        <div className="student-wall" key={group.id}>
          <div className="student-grid">
            {group.images.map((image, index) => (
              <img
                key={image.id}
                src={contentImageUrl(image.image)}
                alt={image.title || `Student ${index + 1}`}
                loading="lazy"
                decoding="async"
              />
            ))}
          </div>
          <div className="info-card top-card">
            <TopOverlay text={group.overlayTitle || "SUCCESS OF VSOURCE"} />
          </div>
          <div className="info-card bottom-card">
            <BottomOverlay text={group.overlaySubtitle || "TRUSTED BY 100000+ STUDENTS"} />
          </div>
        </div>
      ))}
      <style>{`
        .student-wall-section {
          background: #fff;
          padding: 0;
          position: relative;
          overflow: hidden;
        }

        .student-wall {
          position: relative;
          max-width: 1200px;
          margin: auto;
          padding: 2rem 0;
        }

        .student-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(80px, 1fr));
          gap: 8px;
          padding: 0 20px;
        }

        .student-grid img {
          width: 100%;
          height: 80px;
          object-fit: cover;
          border-radius: 4px;
          box-shadow: 0 0 3px rgba(0, 0, 0, 0.2);
        }

        .info-card {
          position: absolute;
          width: 100%;
          text-align: center;
          color: white;
          padding: 20px 0;
          background-color: rgba(255, 165, 0, 0.8);
          font-family: Arial, sans-serif;
          z-index: 2;
        }

        .top-card {
          top: 20%;
          transform: translateY(-50%);
        }

        .bottom-card {
          bottom: 40%;
          transform: translateY(50%);
        }

        .info-card h2 {
          font-size: 2rem;
          letter-spacing: 5px;
          margin: 0;
          font-weight: 500;
        }

        .info-card p {
          font-size: 1.2rem;
          margin: 5px 0 0;
        }

        .bottom-card h2 span {
          font-size: 2.5rem;
        }

        @media (max-width: 768px) {
          .student-grid {
            grid-template-columns: repeat(6, 1fr) !important;
          }
        }
      `}</style>
    </section>
  );
}

export default memo(StudentSuccess);
