import { memo, useEffect, useMemo, useState } from "react";
import AnimateOnScroll from "@/components/AnimateOnScroll";
import Successstories from "@/components/home/studentsuccess";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import BannerSkeleton from "@/Loaders/about-us/BannerSkeleton";
import type { PublicGalleryResponse } from "@/lib/types/Gallery";
import { Coffee, FileCheck, Users } from "lucide-react";
import { contentApi, contentImageUrl } from "@/services/contentApi";

type GalleryLocation = PublicGalleryResponse["locations"][number];
type GalleryArea = GalleryLocation["categories"][number];

const fetchManagedGallery = async (): Promise<PublicGalleryResponse> => {
  const { data } = await contentApi.get("/cms/gallery/public");
  return data;
};

const EMPTY_CATEGORIES: PublicGalleryResponse["categories"] = [];
const EMPTY_GROUPS: PublicGalleryResponse["groups"] = [];
const EMPTY_LOCATIONS: PublicGalleryResponse["locations"] = [];
const EMPTY_AREAS: GalleryArea[] = [];

const normalize = (value: string) => value.trim().toLowerCase();

const GalleryPage = () => {
  const [activeTab, setActiveTab] = useState("all");

  // Use actual CMS ID types (CUID/string), not number.
  const [activeBranch, setActiveBranch] = useState<
    GalleryLocation["id"] | null
  >(null);

  const [activeArea, setActiveArea] = useState<GalleryArea["id"] | null>(null);

  const {
    data: managedGallery,
    isLoading,
    isError,
    error,
  } = useQuery<PublicGalleryResponse>({
    queryKey: ["managed-gallery-public"],
    queryFn: fetchManagedGallery,
  });

  const categories = managedGallery?.categories ?? EMPTY_CATEGORIES;
  const groups = managedGallery?.groups ?? EMPTY_GROUPS;
  const locations = managedGallery?.locations ?? EMPTY_LOCATIONS;

  const successCategoryIds = useMemo(
    () =>
      categories
        .filter((category) =>
          ["student success", "students"].includes(normalize(category.name)),
        )
        .map((category) => category.id),
    [categories],
  );

  const officeCategoryIds = useMemo(
    () =>
      categories
        .filter((category) => normalize(category.name) === "our office")
        .map((category) => category.id),
    [categories],
  );

  const visibleCategories = categories.filter(
    (category) => normalize(category.name) !== "students",
  );

  const activeCategory = categories.find(
    (category) => String(category.id) === activeTab,
  );

  const officeSelected =
    activeTab !== "all" &&
    !!activeCategory &&
    officeCategoryIds.includes(activeCategory.id);

  const successSelected =
    activeTab === "all" ||
    (!!activeCategory && successCategoryIds.includes(activeCategory.id));

  const selectedBranch =
    locations.find((location) => location.id === activeBranch) ?? locations[0];

  const availableAreas = selectedBranch?.categories ?? EMPTY_AREAS;

  const selectedArea =
    availableAreas.find((area) => area.id === activeArea) ?? availableAreas[0];

  // Keep branch selection synchronized with CMS data.
  useEffect(() => {
    if (!locations.some((location) => location.id === activeBranch)) {
      setActiveBranch(locations[0]?.id ?? null);
    }
  }, [locations, activeBranch]);

  // Keep area selection synchronized with selected branch.
  useEffect(() => {
    if (!availableAreas.some((area) => area.id === activeArea)) {
      setActiveArea(availableAreas[0]?.id ?? null);
    }
  }, [availableAreas, activeArea]);

  useEffect(() => {
    if (isError) {
      toast.error("Failed to load gallery images");
      console.error("Gallery loading error:", error);
    }
  }, [isError, error]);

  useEffect(() => {
    if (managedGallery && activeTab !== "all" && !activeCategory) {
      setActiveTab("all");
    }
  }, [managedGallery, activeTab, activeCategory]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  // Normal gallery images.
  const standardImages = useMemo(() => {
    return groups
      .filter((group) => {
        // Exclude Student Success images
        if (successCategoryIds.includes(group.categoryId)) {
          return false;
        }

        // Exclude Our Office images
        if (officeCategoryIds.includes(group.categoryId)) {
          return false;
        }

        // Show all remaining categories or the selected category
        return activeTab === "all" || group.categoryId === activeCategory?.id;
      })
      .flatMap((group) => group.images);
  }, [
    groups,
    activeTab,
    activeCategory,
    successCategoryIds,
    officeCategoryIds,
  ]);

  // Office images remain independent
  const officeImages = selectedArea?.images ?? [];

  if (isLoading || !managedGallery) {
    return <BannerSkeleton />;
  }

  if (isError) return null;

  return (
    <>
      {/* Hero */}
      <section className="pt-36 pb-20 bg-gradient-to-b from-darkblue to-gray-900 text-white">
        <div className="container mx-auto px-4 text-center max-w-3xl">
          <h1 className="text-4xl md:text-5xl font-bold mb-6">
            Our Visual Journey
          </h1>

          <p className="text-xl text-gray-300">
            Explore our offices, photos, and student success moments through our
            visual gallery
          </p>
        </div>
      </section>

      {/* Gallery */}
      <section className="py-16 md:py-20">
        <div className="container mx-auto px-4">
          {/* Main Categories */}
          <div className="flex justify-center mb-12">
            <div className="flex w-max max-w-full overflow-x-auto bg-gray-100 rounded-xl p-1.5 gap-1">
              <button
                type="button"
                onClick={() => setActiveTab("all")}
                className={`shrink-0 whitespace-nowrap px-5 py-3 rounded-lg text-sm font-semibold transition-all ${
                  activeTab === "all"
                    ? "bg-white shadow-md text-primary"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                All
              </button>

              {visibleCategories.map((category) => (
                <button
                  type="button"
                  key={category.id}
                  onClick={() => setActiveTab(String(category.id))}
                  className={`shrink-0 whitespace-nowrap px-5 py-3 rounded-lg text-sm font-semibold transition-all ${
                    activeTab === String(category.id)
                      ? "bg-white shadow-md text-primary"
                      : "text-gray-600 hover:text-gray-900"
                  }`}
                >
                  {category.name}
                </button>
              ))}
            </div>
          </div>

          {/* Student Success */}
          {successSelected && (
            <Successstories
              groups={groups.filter((group) =>
                successCategoryIds.includes(group.categoryId),
              )}
            />
          )}

          {/* Normal Gallery */}
          {!officeSelected && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {standardImages.map((image, index) => (
                <AnimateOnScroll
                  key={`gallery-${image.id}`}
                  delay={index * 100}
                >
                  <div className="bg-white rounded-xl overflow-hidden shadow-md group">
                    <div className="relative h-64 overflow-hidden">
                      <img
                        src={contentImageUrl(image.image)}
                        alt={image.title || "Gallery Photo"}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                        loading="lazy"
                        decoding="async"
                      />
                    </div>
                  </div>
                </AnimateOnScroll>
              ))}

              {standardImages.length === 0 && (
                <div className="col-span-full py-16 text-center text-gray-500">
                  No photographs available in this category.
                </div>
              )}
            </div>
          )}

          {/* OUR OFFICE */}
          {officeSelected && (
            <div className="max-w-7xl mx-auto">
              {/* Branch Selection */}
              <div className="flex justify-center mb-8">
                <div className="flex flex-wrap justify-center gap-3">
                  {locations.map((branch) => (
                    <button
                      type="button"
                      key={branch.id}
                      onClick={() => {
                        setActiveBranch(branch.id);
                        setActiveArea(branch.categories[0]?.id ?? null);
                      }}
                      className={`px-6 py-3 rounded-xl text-sm md:text-base font-semibold transition-all duration-300 border ${
                        selectedBranch?.id === branch.id
                          ? "bg-primary text-white border-primary shadow-lg shadow-blue-900/15"
                          : "bg-white text-gray-600 border-gray-200 hover:border-primary hover:text-primary"
                      }`}
                    >
                      {branch.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Office Areas */}
              {selectedBranch && (
                <>
                  <div className="flex justify-center mb-10">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 w-full max-w-4xl">
                      {availableAreas.map((area) => {
                        const Icon = /cafeteria|food/i.test(area.name)
                          ? Coffee
                          : /application|processing/i.test(area.name)
                            ? FileCheck
                            : Users;

                        return (
                          <button
                            type="button"
                            key={area.id}
                            onClick={() => setActiveArea(area.id)}
                            className={`flex items-center justify-center gap-2 px-4 py-4 rounded-xl border transition-all duration-300 text-sm font-semibold ${
                              selectedArea?.id === area.id
                                ? "bg-blue-50 border-primary text-primary shadow-sm"
                                : "bg-white border-gray-200 text-gray-600 hover:border-blue-300 hover:bg-gray-50"
                            }`}
                          >
                            <Icon size={19} />
                            <span>{area.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Selected Area Images */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {officeImages.map((image, index) => (
                      <AnimateOnScroll
                        key={`office-${image.id}`}
                        delay={index * 80}
                      >
                        <div className="relative h-64 md:h-72 rounded-2xl overflow-hidden bg-gray-100 shadow-md group">
                          <img
                            src={contentImageUrl(image.image)}
                            alt={`${selectedBranch.name} ${selectedArea?.name || "office"} ${index + 1}`}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                          />
                        </div>
                      </AnimateOnScroll>
                    ))}
                  </div>

                  {officeImages.length === 0 && (
                    <div className="py-16 text-center text-gray-500">
                      No photographs available for this office area.
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </section>
    </>
  );
};

export default memo(GalleryPage);
