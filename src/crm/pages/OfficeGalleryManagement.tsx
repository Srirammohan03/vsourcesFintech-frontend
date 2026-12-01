import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import {
  Edit,
  Eye,
  EyeOff,
  GripVertical,
  ImagePlus,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import type { OfficeImage, OfficeImageCategory, OfficeLocation } from "@/lib/types/Gallery";
import { contentImageUrl } from "@/services/contentApi";
import crmApi from "@/services/crmApi";

type QueuedImage = { key: string; file: File; preview: string };
type ImageDraft = OfficeImage & { preview: string; file: File | null };

function messageFor(error: unknown) {
  return isAxiosError<{ message?: string }>(error)
    ? error.response?.data?.message
    : undefined;
}

function moveItem<T>(items: T[], from: number, to: number) {
  const updated = [...items];
  const [moved] = updated.splice(from, 1);
  updated.splice(to, 0, moved);
  return updated;
}

export default function OfficeGalleryManagement() {
  const [locations, setLocations] = useState<OfficeLocation[]>([]);
  const [locationId, setLocationId] = useState<number | null>(null);
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [newLocationName, setNewLocationName] = useState("");
  const [newCategoryName, setNewCategoryName] = useState("");
  const [queue, setQueue] = useState<QueuedImage[]>([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [editingImage, setEditingImage] = useState<ImageDraft | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [draggingFiles, setDraggingFiles] = useState(false);
  const [draggedLocationId, setDraggedLocationId] = useState<number | null>(null);
  const [draggedCategoryId, setDraggedCategoryId] = useState<number | null>(null);
  const [draggedImageId, setDraggedImageId] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const queueRef = useRef(queue);
  queueRef.current = queue;

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await crmApi.get<OfficeLocation[]>("/cms/gallery/office/locations");
      setLocations(data);
      setLocationId((current) =>
        data.some((location) => location.id === current) ? current : data[0]?.id ?? null,
      );
      setCategoryId((current) => {
        const selected = data.find((location) => location.id === locationId);
        const categories = selected?.categories ?? data[0]?.categories ?? [];
        return categories.some((category) => category.id === current)
          ? current
          : categories[0]?.id ?? null;
      });
      setSelectedIds([]);
    } catch (error) {
      toast.error(messageFor(error) || "Failed to load office gallery");
    } finally {
      setLoading(false);
    }
  }, [locationId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(
    () => () => queueRef.current.forEach((item) => URL.revokeObjectURL(item.preview)),
    [],
  );

  const activeLocation = locations.find((location) => location.id === locationId);
  const activeCategory = activeLocation?.categories.find(
    (category) => category.id === categoryId,
  );

  const addFiles = (files: FileList | File[]) => {
    const accepted: File[] = [];
    Array.from(files).forEach((file) => {
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        toast.error(`${file.name}: choose a JPG, PNG, or WebP image`);
      } else if (file.size > 10 * 1024 * 1024) {
        toast.error(`${file.name}: image must be 10 MB or smaller`);
      } else {
        accepted.push(file);
      }
    });
    setQueue((current) => [
      ...current,
      ...accepted.map((file) => ({
        key: `${file.name}-${file.lastModified}-${Math.random()}`,
        file,
        preview: URL.createObjectURL(file),
      })),
    ]);
  };

  const clearQueue = () => {
    queue.forEach((item) => URL.revokeObjectURL(item.preview));
    setQueue([]);
  };

  const createLocation = async (event: FormEvent) => {
    event.preventDefault();
    const name = newLocationName.trim();
    if (!name) return;
    setSaving(true);
    try {
      const { data } = await crmApi.post<OfficeLocation>("/cms/gallery/office/locations", {
        name,
      });
      setNewLocationName("");
      setLocationId(data.id);
      toast.success("Office location created");
      await loadData();
    } catch (error) {
      toast.error(messageFor(error) || "Failed to create office location");
    } finally {
      setSaving(false);
    }
  };

  const updateLocation = async (
    location: OfficeLocation,
    values: Partial<Pick<OfficeLocation, "name" | "isPublished">>,
  ) => {
    try {
      await crmApi.put(`/cms/gallery/office/locations/${location.id}`, values);
      await loadData();
    } catch (error) {
      toast.error(messageFor(error) || "Failed to update office location");
    }
  };

  const deleteLocation = async (location: OfficeLocation) => {
    if (!window.confirm(`Delete "${location.name}" and all its categories and photographs?`)) {
      return;
    }
    try {
      await crmApi.delete(`/cms/gallery/office/locations/${location.id}`);
      toast.success("Office location deleted");
      await loadData();
    } catch (error) {
      toast.error(messageFor(error) || "Failed to delete office location");
    }
  };

  const reorderLocations = async (sourceId: number, targetId: number) => {
    const from = locations.findIndex((item) => item.id === sourceId);
    const to = locations.findIndex((item) => item.id === targetId);
    if (from < 0 || to < 0 || from === to) return;
    const reordered = moveItem(locations, from, to);
    setLocations(reordered.map((item, index) => ({ ...item, displayOrder: index })));
    try {
      await crmApi.put("/cms/gallery/office/locations/reorder", {
        ids: reordered.map((item) => item.id),
      });
    } catch (error) {
      toast.error(messageFor(error) || "Failed to save location order");
      await loadData();
    }
  };

  const createCategory = async (event: FormEvent) => {
    event.preventDefault();
    const name = newCategoryName.trim();
    if (!locationId || !name) return;
    setSaving(true);
    try {
      const { data } = await crmApi.post<OfficeImageCategory>(
        `/cms/gallery/office/locations/${locationId}/categories`,
        { name },
      );
      setNewCategoryName("");
      setCategoryId(data.id);
      toast.success("Office image category created");
      await loadData();
    } catch (error) {
      toast.error(messageFor(error) || "Failed to create office image category");
    } finally {
      setSaving(false);
    }
  };

  const updateCategory = async (
    category: OfficeImageCategory,
    values: Partial<Pick<OfficeImageCategory, "name" | "isPublished">>,
  ) => {
    try {
      await crmApi.put(`/cms/gallery/office/categories/${category.id}`, values);
      await loadData();
    } catch (error) {
      toast.error(messageFor(error) || "Failed to update office image category");
    }
  };

  const deleteCategory = async (category: OfficeImageCategory) => {
    if (!window.confirm(`Delete "${category.name}" and its ${category.images.length} photographs?`)) {
      return;
    }
    try {
      await crmApi.delete(`/cms/gallery/office/categories/${category.id}`);
      toast.success("Office image category deleted");
      await loadData();
    } catch (error) {
      toast.error(messageFor(error) || "Failed to delete office image category");
    }
  };

  const reorderCategories = async (sourceId: number, targetId: number) => {
    const categories = activeLocation?.categories ?? [];
    const from = categories.findIndex((item) => item.id === sourceId);
    const to = categories.findIndex((item) => item.id === targetId);
    if (from < 0 || to < 0 || from === to || !locationId) return;
    const reordered = moveItem(categories, from, to);
    setLocations((current) =>
      current.map((location) =>
        location.id === locationId
          ? { ...location, categories: reordered.map((item, index) => ({ ...item, displayOrder: index })) }
          : location,
      ),
    );
    try {
      await crmApi.put("/cms/gallery/office/categories/reorder", {
        locationId,
        ids: reordered.map((item) => item.id),
      });
    } catch (error) {
      toast.error(messageFor(error) || "Failed to save category order");
      await loadData();
    }
  };

  const uploadImages = async () => {
    if (!categoryId || queue.length === 0) return;
    const formData = new FormData();
    queue.forEach((item) => formData.append("images", item.file));
    setSaving(true);
    setProgress(0);
    try {
      await crmApi.post(`/cms/gallery/office/categories/${categoryId}/images`, formData, {
        onUploadProgress: (event) => {
          if (event.total) setProgress(Math.round((event.loaded / event.total) * 100));
        },
      });
      clearQueue();
      toast.success("Office photographs uploaded");
      await loadData();
    } catch (error) {
      toast.error(messageFor(error) || "Failed to upload office photographs");
    } finally {
      setSaving(false);
      setProgress(null);
    }
  };

  const editImage = (image: OfficeImage) => {
    setEditingImage({ ...image, preview: contentImageUrl(image.image), file: null });
  };

  const closeImageEditor = () => {
    if (editingImage?.preview.startsWith("blob:")) URL.revokeObjectURL(editingImage.preview);
    setEditingImage(null);
  };

  const saveImage = async () => {
    if (!editingImage) return;
    if (!editingImage.title.trim()) {
      toast.error("Photograph title cannot be empty");
      return;
    }
    const data = new FormData();
    data.append("title", editingImage.title.trim());
    data.append("description", editingImage.description);
    data.append("isPublished", String(editingImage.isPublished));
    data.append("displayOrder", String(editingImage.displayOrder));
    if (editingImage.file) data.append("image", editingImage.file);
    setSaving(true);
    try {
      await crmApi.put(`/cms/gallery/office/images/${editingImage.id}`, data);
      closeImageEditor();
      toast.success("Office photograph updated");
      await loadData();
    } catch (error) {
      toast.error(messageFor(error) || "Failed to update office photograph");
    } finally {
      setSaving(false);
    }
  };

  const deleteImage = async (image: OfficeImage) => {
    if (!window.confirm(`Delete "${image.title}"?`)) return;
    try {
      await crmApi.delete(`/cms/gallery/office/images/${image.id}`);
      toast.success("Office photograph deleted");
      await loadData();
    } catch (error) {
      toast.error(messageFor(error) || "Failed to delete office photograph");
    }
  };

  const deleteSelected = async () => {
    if (
      selectedIds.length === 0 ||
      !window.confirm(`Delete ${selectedIds.length} selected photographs?`)
    ) {
      return;
    }
    setSaving(true);
    try {
      await crmApi.delete("/cms/gallery/office/images/bulk", { data: { ids: selectedIds } });
      toast.success(`${selectedIds.length} photographs deleted`);
      await loadData();
    } catch (error) {
      toast.error(messageFor(error) || "Failed to delete selected photographs");
    } finally {
      setSaving(false);
    }
  };

  const toggleImagePublished = async (image: OfficeImage) => {
    try {
      await crmApi.put(`/cms/gallery/office/images/${image.id}`, {
        isPublished: !image.isPublished,
      });
      await loadData();
    } catch (error) {
      toast.error(messageFor(error) || "Failed to update photograph status");
    }
  };

  const reorderImages = async (sourceId: number, targetId: number) => {
    if (!activeCategory) return;
    const from = activeCategory.images.findIndex((item) => item.id === sourceId);
    const to = activeCategory.images.findIndex((item) => item.id === targetId);
    if (from < 0 || to < 0 || from === to) return;
    const reordered = moveItem(activeCategory.images, from, to);
    setLocations((current) =>
      current.map((location) => ({
        ...location,
        categories: location.categories.map((category) =>
          category.id === activeCategory.id
            ? { ...category, images: reordered.map((item, index) => ({ ...item, displayOrder: index })) }
            : category,
        ),
      })),
    );
    try {
      await crmApi.put("/cms/gallery/office/images/reorder", {
        categoryId: activeCategory.id,
        ids: reordered.map((item) => item.id),
      });
    } catch (error) {
      toast.error(messageFor(error) || "Failed to save photograph order");
      await loadData();
    }
  };

  const filteredImages = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (activeCategory?.images ?? []).filter(
      (image) =>
        !term ||
        image.title.toLowerCase().includes(term) ||
        image.description.toLowerCase().includes(term),
    );
  }, [activeCategory, search]);
  const pageSize = 12;
  const pageCount = Math.max(1, Math.ceil(filteredImages.length / pageSize));
  const pageImages = filteredImages.slice((page - 1) * pageSize, page * pageSize);

  useEffect(() => {
    setPage(1);
    setSelectedIds([]);
  }, [categoryId, search]);

  const renameLocation = (location: OfficeLocation) => {
    const name = window.prompt("Location name", location.name);
    if (name?.trim() && name.trim() !== location.name) {
      void updateLocation(location, { name: name.trim() });
    }
  };

  const renameCategory = (category: OfficeImageCategory) => {
    const name = window.prompt("Image category name", category.name);
    if (name?.trim() && name.trim() !== category.name) {
      void updateCategory(category, { name: name.trim() });
    }
  };

  const categories = activeLocation?.categories ?? [];

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-gray-200 bg-white p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold">Office locations</h2>
            <p className="mt-1 text-sm text-gray-500">Drag locations to change their public order.</p>
          </div>
          <form onSubmit={createLocation} className="flex gap-2">
            <input
              value={newLocationName}
              onChange={(event) => setNewLocationName(event.target.value)}
              placeholder="New location"
              aria-label="New office location"
              className="min-w-0 rounded-lg border border-gray-300 px-3 py-2"
            />
            <button
              type="submit"
              disabled={saving || !newLocationName.trim()}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 font-medium text-white disabled:opacity-50"
            >
              <Plus size={17} /> Add
            </button>
          </form>
        </div>
        <div className="flex flex-wrap gap-2">
          {locations.map((location) => (
            <div
              key={location.id}
              draggable
              onDragStart={(event) => {
                setDraggedLocationId(location.id);
                event.dataTransfer.effectAllowed = "move";
              }}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                if (draggedLocationId !== null) {
                  void reorderLocations(draggedLocationId, location.id);
                }
                setDraggedLocationId(null);
              }}
              onDragEnd={() => setDraggedLocationId(null)}
              className={`flex items-center gap-1 rounded-xl border p-2 ${
                location.id === locationId ? "border-blue-500 bg-blue-50" : "border-gray-200"
              }`}
            >
              <GripVertical className="cursor-grab text-gray-400" size={17} />
              <button
                type="button"
                onClick={() => {
                  setLocationId(location.id);
                  setCategoryId(location.categories[0]?.id ?? null);
                }}
                className="px-2 py-1 text-sm font-medium"
              >
                {location.name}
              </button>
              <button
                type="button"
                onClick={() => renameLocation(location)}
                aria-label={`Rename ${location.name}`}
                className="rounded p-1 text-blue-600 hover:bg-white"
              >
                <Edit size={15} />
              </button>
              <button
                type="button"
                onClick={() => void updateLocation(location, { isPublished: !location.isPublished })}
                aria-label={location.isPublished ? "Unpublish location" : "Publish location"}
                title={location.isPublished ? "Unpublish location" : "Publish location"}
                className="rounded p-1 text-gray-600 hover:bg-white"
              >
                {location.isPublished ? <Eye size={16} /> : <EyeOff size={16} />}
              </button>
              <button
                type="button"
                onClick={() => void deleteLocation(location)}
                aria-label={`Delete ${location.name}`}
                className="rounded p-1 text-red-600 hover:bg-white"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
          {!loading && locations.length === 0 && (
            <p className="text-sm text-gray-500">No locations yet. Add one to get started.</p>
          )}
        </div>
      </section>

      {activeLocation && (
        <>
          <section className="rounded-2xl border border-gray-200 bg-white p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold">{activeLocation.name} categories</h2>
                <p className="mt-1 text-sm text-gray-500">Drag categories to change their display order.</p>
              </div>
              <form onSubmit={createCategory} className="flex gap-2">
                <input
                  value={newCategoryName}
                  onChange={(event) => setNewCategoryName(event.target.value)}
                  placeholder="New image category"
                  aria-label="New office image category"
                  className="min-w-0 rounded-lg border border-gray-300 px-3 py-2"
                />
                <button
                  type="submit"
                  disabled={saving || !newCategoryName.trim()}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 font-medium text-white disabled:opacity-50"
                >
                  <Plus size={17} /> Add
                </button>
              </form>
            </div>
            <div className="flex flex-wrap gap-2">
              {categories.map((category) => (
                <div
                  key={category.id}
                  draggable
                  onDragStart={() => setDraggedCategoryId(category.id)}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => {
                    event.preventDefault();
                    if (draggedCategoryId !== null) {
                      void reorderCategories(draggedCategoryId, category.id);
                    }
                    setDraggedCategoryId(null);
                  }}
                  onDragEnd={() => setDraggedCategoryId(null)}
                  className={`flex items-center gap-1 rounded-xl border p-2 ${
                    category.id === categoryId ? "border-blue-500 bg-blue-50" : "border-gray-200"
                  }`}
                >
                  <GripVertical className="cursor-grab text-gray-400" size={17} />
                  <button
                    type="button"
                    onClick={() => setCategoryId(category.id)}
                    className="px-2 py-1 text-sm font-medium"
                  >
                    {category.name}
                  </button>
                  <button
                    type="button"
                    onClick={() => renameCategory(category)}
                    aria-label={`Rename ${category.name}`}
                    className="rounded p-1 text-blue-600 hover:bg-white"
                  >
                    <Edit size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => void updateCategory(category, { isPublished: !category.isPublished })}
                    aria-label={category.isPublished ? "Unpublish category" : "Publish category"}
                    className="rounded p-1 text-gray-600 hover:bg-white"
                  >
                    {category.isPublished ? <Eye size={16} /> : <EyeOff size={16} />}
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteCategory(category)}
                    aria-label={`Delete ${category.name}`}
                    className="rounded p-1 text-red-600 hover:bg-white"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
              {!loading && categories.length === 0 && (
                <p className="text-sm text-gray-500">No image categories for this location yet.</p>
              )}
            </div>
          </section>

          {activeCategory && (
            <>
              <section className="rounded-2xl border border-gray-200 bg-white p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-semibold">{activeCategory.name} photographs</h2>
                    <p className="mt-1 text-sm text-gray-500">
                      JPG, PNG, and WebP; up to 10 MB per image and 100 images per upload.
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {selectedIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => void deleteSelected()}
                        disabled={saving}
                        className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-3 py-2 font-medium text-white"
                      >
                        <Trash2 size={16} /> Delete selected ({selectedIds.length})
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => inputRef.current?.click()}
                      className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 font-medium text-white"
                    >
                      <ImagePlus size={17} /> Select images
                    </button>
                  </div>
                </div>
                <div
                  onDragOver={(event) => {
                    event.preventDefault();
                    setDraggingFiles(true);
                  }}
                  onDragLeave={() => setDraggingFiles(false)}
                  onDrop={(event) => {
                    event.preventDefault();
                    setDraggingFiles(false);
                    addFiles(event.dataTransfer.files);
                  }}
                  className={`rounded-xl border-2 border-dashed p-5 text-center ${
                    draggingFiles ? "border-blue-600 bg-blue-50" : "border-gray-300 bg-gray-50"
                  }`}
                >
                  <p className="font-medium">Drag and drop photographs here</p>
                  <p className="mt-1 text-sm text-gray-500">Preview files before uploading.</p>
                </div>
                <input
                  ref={inputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  className="hidden"
                  onChange={(event) => {
                    if (event.target.files) addFiles(event.target.files);
                    event.target.value = "";
                  }}
                />

                {queue.length > 0 && (
                  <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50 p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <h3 className="font-semibold">{queue.length} photographs ready to upload</h3>
                      <button
                        type="button"
                        onClick={clearQueue}
                        disabled={saving}
                        className="rounded p-1 text-gray-500"
                        aria-label="Clear upload queue"
                      >
                        <X size={18} />
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-8">
                      {queue.map((item) => (
                        <div key={item.key} className="relative">
                          <img
                            src={item.preview}
                            alt={item.file.name}
                            className="h-24 w-full rounded-lg object-cover"
                          />
                          <p className="truncate text-xs text-gray-600">{item.file.name}</p>
                        </div>
                      ))}
                    </div>
                    {progress !== null && (
                      <div className="mt-3" aria-live="polite">
                        <div className="h-2 overflow-hidden rounded-full bg-gray-200">
                          <div className="h-full bg-blue-600" style={{ width: `${progress}%` }} />
                        </div>
                        <p className="mt-1 text-xs text-gray-600">Uploading {progress}%</p>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => void uploadImages()}
                      disabled={saving}
                      className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 font-medium text-white disabled:opacity-50"
                    >
                      <Upload size={16} /> {saving ? "Uploading..." : "Upload photographs"}
                    </button>
                  </div>
                )}
              </section>

              <div className="grid gap-3 md:grid-cols-[1fr_auto]">
                <div className="relative">
                  <Search size={18} className="absolute left-4 top-4 text-gray-400" />
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search photographs..."
                    className="w-full rounded-xl border border-gray-300 py-3 pl-11 pr-4"
                  />
                </div>
                <span className="self-center text-sm text-gray-500">
                  {filteredImages.length} photograph{filteredImages.length === 1 ? "" : "s"}
                </span>
              </div>

              {loading ? (
                <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center text-gray-500">
                  Loading office gallery...
                </div>
              ) : pageImages.length === 0 ? (
                <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center text-gray-500">
                  No photographs found.
                </div>
              ) : (
                <>
                  <label className="inline-flex items-center gap-2 text-sm text-gray-600">
                    <input
                      type="checkbox"
                      checked={
                        pageImages.length > 0 &&
                        pageImages.every((image) => selectedIds.includes(image.id))
                      }
                      onChange={() =>
                        setSelectedIds((current) =>
                          pageImages.every((image) => current.includes(image.id))
                            ? current.filter((id) => !pageImages.some((image) => image.id === id))
                            : [...new Set([...current, ...pageImages.map((image) => image.id)])],
                        )
                      }
                    />
                    Select this page
                  </label>
                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {pageImages.map((image) => (
                      <article
                        key={image.id}
                        draggable={activeCategory.images.length > 1 && !search.trim()}
                        onDragStart={(event) => {
                          setDraggedImageId(image.id);
                          event.dataTransfer.effectAllowed = "move";
                        }}
                        onDragOver={(event) => {
                          if (draggedImageId !== null && draggedImageId !== image.id) {
                            event.preventDefault();
                          }
                        }}
                        onDrop={(event) => {
                          event.preventDefault();
                          if (draggedImageId !== null) {
                            void reorderImages(draggedImageId, image.id);
                          }
                          setDraggedImageId(null);
                        }}
                        onDragEnd={() => setDraggedImageId(null)}
                        className="overflow-hidden rounded-xl border border-gray-200 bg-white"
                      >
                        <div className="relative">
                          <img
                            src={contentImageUrl(image.image)}
                            alt={image.title}
                            className="h-48 w-full object-cover"
                          />
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(image.id)}
                            onChange={() =>
                              setSelectedIds((current) =>
                                current.includes(image.id)
                                  ? current.filter((id) => id !== image.id)
                                  : [...current, image.id],
                              )
                            }
                            aria-label={`Select ${image.title}`}
                            className="absolute left-2 top-2 h-4 w-4 rounded bg-white"
                          />
                          <span className="absolute right-2 top-2 rounded bg-black/60 px-2 py-1 text-xs text-white">
                            <GripVertical className="inline" size={14} /> {image.displayOrder + 1}
                          </span>
                        </div>
                        <div className="p-3">
                          <p className="truncate font-medium">{image.title}</p>
                          {image.description && (
                            <p className="mt-1 truncate text-xs text-gray-500">{image.description}</p>
                          )}
                          <div className="mt-2 flex items-center justify-between">
                            <span className={image.isPublished ? "text-xs text-green-700" : "text-xs text-gray-500"}>
                              {image.isPublished ? "Published" : "Unpublished"}
                            </span>
                            <div className="flex">
                              <button
                                type="button"
                                onClick={() => void toggleImagePublished(image)}
                                aria-label={image.isPublished ? "Unpublish photograph" : "Publish photograph"}
                                className="rounded p-1.5 text-gray-600"
                              >
                                {image.isPublished ? <Eye size={16} /> : <EyeOff size={16} />}
                              </button>
                              <button
                                type="button"
                                onClick={() => editImage(image)}
                                aria-label="Edit photograph"
                                className="rounded p-1.5 text-blue-600"
                              >
                                <Edit size={16} />
                              </button>
                              <button
                                type="button"
                                onClick={() => void deleteImage(image)}
                                aria-label="Delete photograph"
                                className="rounded p-1.5 text-red-600"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                  {pageCount > 1 && (
                    <div className="flex items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={() => setPage((current) => Math.max(1, current - 1))}
                        disabled={page === 1}
                        className="rounded-lg border px-3 py-2 disabled:opacity-40"
                      >
                        Previous
                      </button>
                      <span className="text-sm text-gray-600">
                        Page {page} of {pageCount}
                      </span>
                      <button
                        type="button"
                        onClick={() => setPage((current) => Math.min(pageCount, current + 1))}
                        disabled={page === pageCount}
                        className="rounded-lg border px-3 py-2 disabled:opacity-40"
                      >
                        Next
                      </button>
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </>
      )}

      {editingImage && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-bold">Edit office photograph</h2>
              <button type="button" onClick={closeImageEditor} aria-label="Close image editor">
                <X />
              </button>
            </div>
            <div className="grid gap-5 md:grid-cols-[180px_1fr]">
              <div>
                <img
                  src={editingImage.preview}
                  alt={editingImage.title}
                  className="h-40 w-full rounded-xl object-cover"
                />
                <label className="mt-3 block text-sm font-medium">
                  Replace photograph
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="mt-1 block w-full text-sm"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (!file) return;
                      if (
                        !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
                        file.size > 10 * 1024 * 1024
                      ) {
                        toast.error("Choose a JPG, PNG, or WebP image up to 10 MB");
                        event.target.value = "";
                        return;
                      }
                      if (editingImage.preview.startsWith("blob:")) URL.revokeObjectURL(editingImage.preview);
                      setEditingImage({
                        ...editingImage,
                        file,
                        preview: URL.createObjectURL(file),
                      });
                      event.target.value = "";
                    }}
                  />
                </label>
              </div>
              <div className="space-y-3">
                <label className="block text-sm font-medium">
                  Title
                  <input
                    value={editingImage.title}
                    onChange={(event) => setEditingImage({ ...editingImage, title: event.target.value })}
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 font-normal"
                  />
                </label>
                <label className="block text-sm font-medium">
                  Description
                  <textarea
                    value={editingImage.description}
                    onChange={(event) =>
                      setEditingImage({ ...editingImage, description: event.target.value })
                    }
                    rows={3}
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 font-normal"
                  />
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={editingImage.isPublished}
                    onChange={(event) =>
                      setEditingImage({ ...editingImage, isPublished: event.target.checked })
                    }
                  />
                  Photograph published
                </label>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={closeImageEditor} className="rounded-lg border px-4 py-2">
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void saveImage()}
                disabled={saving}
                className="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white disabled:opacity-50"
              >
                Save photograph
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
