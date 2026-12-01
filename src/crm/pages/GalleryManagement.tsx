import { useCallback, useEffect, useRef, useState } from "react";
import type { Dispatch, FormEvent, SetStateAction } from "react";
import {
  Check,
  ChevronDown,
  ChevronRight,
  Edit,
  Eye,
  EyeOff,
  FolderPlus,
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
import Successstories from "@/components/home/studentsuccess";
import type {
  GalleryCategory,
  GalleryGroup,
  ManagedGalleryImage,
} from "@/lib/types/Gallery";
import { contentImageUrl } from "@/services/contentApi";
import crmApi from "@/services/crmApi";
import Layout from "../components/Layout";
import OfficeGalleryManagement from "./OfficeGalleryManagement";

type QueuedFile = {
  key: string;
  file: File;
  preview: string;
};

type GroupDraft = {
  id: number;
  name: string;
  categoryId: number;
  overlayTitle: string;
  overlaySubtitle: string;
  isVisible: boolean;
  isPublished: boolean;
};

type ImageDraft = ManagedGalleryImage & {
  preview: string;
  file: File | null;
};

function getErrorMessage(error: unknown) {
  return isAxiosError<{ message?: string }>(error)
    ? error.response?.data?.message
    : undefined;
}

function fileKey(file: File) {
  return `${file.name}-${file.lastModified}-${Math.random()}`;
}

function moveItem<T>(items: T[], from: number, to: number) {
  const updated = [...items];
  const [moved] = updated.splice(from, 1);
  updated.splice(to, 0, moved);
  return updated;
}

export default function GalleryManagement() {
  const [managementSection, setManagementSection] = useState<"photos" | "success" | "office">("photos");
  const [categories, setCategories] = useState<GalleryCategory[]>([]);
  const [groups, setGroups] = useState<GalleryGroup[]>([]);
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);

  const [categoryName, setCategoryName] = useState("");
  const [editingCategoryId, setEditingCategoryId] = useState<number | null>(null);
  const [categoryDraft, setCategoryDraft] = useState("");

  const [newGroupName, setNewGroupName] = useState("");
  const [newGroupCategoryId, setNewGroupCategoryId] = useState("");
  const [newGroupPublished, setNewGroupPublished] = useState(false);
  const [newGroupVisible, setNewGroupVisible] = useState(true);
  const [newOverlayTitle, setNewOverlayTitle] = useState("SUCCESS OF VSOURCE");
  const [newOverlaySubtitle, setNewOverlaySubtitle] = useState("TRUSTED BY 100000+ STUDENTS");
  const [newGroupFiles, setNewGroupFiles] = useState<QueuedFile[]>([]);
  const [additionalFiles, setAdditionalFiles] = useState<QueuedFile[]>([]);
  const [uploadTarget, setUploadTarget] = useState<number | null>(null);
  const [expandedGroups, setExpandedGroups] = useState<number[]>([]);
  const [editingGroup, setEditingGroup] = useState<GroupDraft | null>(null);
  const [editingImage, setEditingImage] = useState<ImageDraft | null>(null);
  const [previewGroupId, setPreviewGroupId] = useState<number | null>(null);
  const [selectedImageIds, setSelectedImageIds] = useState<number[]>([]);
  const [selectedGroupIds, setSelectedGroupIds] = useState<number[]>([]);
  const [groupPage, setGroupPage] = useState(1);
  const [draggedGroupId, setDraggedGroupId] = useState<number | null>(null);
  const [dragOverGroupId, setDragOverGroupId] = useState<number | null>(null);
  const [draggedImageId, setDraggedImageId] = useState<number | null>(null);
  const [dragOverImageId, setDragOverImageId] = useState<number | null>(null);
  const [draggedCategoryId, setDraggedCategoryId] = useState<number | null>(null);
  const [draggingFiles, setDraggingFiles] = useState(false);

  const newGroupFileInput = useRef<HTMLInputElement>(null);
  const additionalFileInput = useRef<HTMLInputElement>(null);
  const queuedFilesRef = useRef<QueuedFile[]>([]);
  queuedFilesRef.current = [...newGroupFiles, ...additionalFiles];

  useEffect(
    () => () => queuedFilesRef.current.forEach((item) => URL.revokeObjectURL(item.preview)),
    [],
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [categoryResponse, groupResponse] = await Promise.all([
        crmApi.get<GalleryCategory[]>("/cms/gallery/categories"),
        crmApi.get<GalleryGroup[]>("/cms/gallery/groups"),
      ]);
      setCategories(categoryResponse.data);
      setGroups(groupResponse.data);
      setSelectedImageIds([]);
      setNewGroupCategoryId((current) => {
        if (current && categoryResponse.data.some((category) => String(category.id) === current)) {
          return current;
        }
        return categoryResponse.data[0] ? String(categoryResponse.data[0].id) : "";
      });
    } catch (error) {
      toast.error(getErrorMessage(error) || "Failed to load gallery management data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const addFiles = (
    files: FileList | File[],
    setQueue: Dispatch<SetStateAction<QueuedFile[]>>,
  ) => {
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
        key: fileKey(file),
        file,
        preview: URL.createObjectURL(file),
      })),
    ]);
  };

  const removeQueuedFile = (
    key: string,
    queue: QueuedFile[],
    setQueue: Dispatch<SetStateAction<QueuedFile[]>>,
  ) => {
    const queued = queue.find((item) => item.key === key);
    if (queued) URL.revokeObjectURL(queued.preview);
    setQueue((current) => current.filter((item) => item.key !== key));
  };

  const clearQueue = (
    queue: QueuedFile[],
    setQueue: Dispatch<SetStateAction<QueuedFile[]>>,
  ) => {
    queue.forEach((item) => URL.revokeObjectURL(item.preview));
    setQueue([]);
  };

  const addCategory = async (event: FormEvent) => {
    event.preventDefault();
    const name = categoryName.trim();
    if (!name) return;

    setSaving(true);
    try {
      const { data } = await crmApi.post<GalleryCategory>("/cms/gallery/categories", { name });
      setCategories((current) => [...current, data]);
      setCategoryName("");
      toast.success("Gallery category created");
    } catch (error) {
      toast.error(getErrorMessage(error) || "Failed to create gallery category");
    } finally {
      setSaving(false);
    }
  };

  const saveCategory = async (id: number) => {
    const name = categoryDraft.trim();
    if (!name) {
      toast.error("Category name cannot be empty");
      return;
    }

    setSaving(true);
    try {
      const { data } = await crmApi.put<GalleryCategory>(`/cms/gallery/categories/${id}`, {
        name,
      });
      setCategories((current) => current.map((category) => (category.id === id ? data : category)));
      setGroups((current) =>
        current.map((group) =>
          group.categoryId === id ? { ...group, category: { id, name } } : group,
        ),
      );
      setEditingCategoryId(null);
      toast.success("Gallery category updated");
    } catch (error) {
      toast.error(getErrorMessage(error) || "Failed to update gallery category");
    } finally {
      setSaving(false);
    }
  };

  const deleteCategory = async (category: GalleryCategory) => {
    if (category.isSystem) {
      toast.error("Default gallery categories cannot be deleted");
      return;
    }
    const groupCount = groups.filter((group) => group.categoryId === category.id).length;
    if (groupCount > 0) {
      toast.error("Move or delete this category's groups before deleting it");
      return;
    }
    if (!window.confirm(`Delete the "${category.name}" category?`)) return;

    try {
      await crmApi.delete(`/cms/gallery/categories/${category.id}`);
      setCategories((current) => current.filter((item) => item.id !== category.id));
      if (categoryFilter === String(category.id)) setCategoryFilter("all");
      toast.success("Gallery category deleted");
    } catch (error) {
      toast.error(getErrorMessage(error) || "Failed to delete gallery category");
    }
  };

  const createGroup = async (event: FormEvent) => {
    event.preventDefault();
    if (!newGroupName.trim() || !newGroupCategoryId) {
      toast.error("Group name and category are required");
      return;
    }

    const formData = new FormData();
    formData.append("name", newGroupName.trim());
    formData.append("categoryId", newGroupCategoryId);
    formData.append("isVisible", String(newGroupVisible));
    formData.append("isPublished", String(newGroupPublished));
    formData.append("overlayTitle", newOverlayTitle);
    formData.append("overlaySubtitle", newOverlaySubtitle);
    newGroupFiles.forEach((item) => formData.append("images", item.file));

    setSaving(true);
    setUploadProgress(0);
    try {
      const { data } = await crmApi.post<GalleryGroup>("/cms/gallery/groups", formData, {
        onUploadProgress: (event) => {
          if (event.total) {
            setUploadProgress(Math.round((event.loaded / event.total) * 100));
          }
        },
      });
      clearQueue(newGroupFiles, setNewGroupFiles);
      setNewGroupName("");
      setNewGroupPublished(false);
      setNewGroupVisible(true);
      setNewOverlayTitle("SUCCESS OF VSOURCE");
      setNewOverlaySubtitle("TRUSTED BY 100000+ STUDENTS");
      setExpandedGroups((current) => [...new Set([...current, data.id])]);
      toast.success("Gallery group created");
      await loadData();
    } catch (error) {
      toast.error(getErrorMessage(error) || "Failed to create gallery group");
    } finally {
      setSaving(false);
      setUploadProgress(null);
    }
  };

  const uploadMoreImages = async () => {
    if (uploadTarget === null || additionalFiles.length === 0) return;
    const formData = new FormData();
    additionalFiles.forEach((item) => formData.append("images", item.file));

    setSaving(true);
    setUploadProgress(0);
    try {
      await crmApi.post(`/cms/gallery/groups/${uploadTarget}/images`, formData, {
        onUploadProgress: (event) => {
          if (event.total) {
            setUploadProgress(Math.round((event.loaded / event.total) * 100));
          }
        },
      });
      clearQueue(additionalFiles, setAdditionalFiles);
      setUploadTarget(null);
      toast.success("Images added to the group");
      await loadData();
    } catch (error) {
      toast.error(getErrorMessage(error) || "Failed to add images");
    } finally {
      setSaving(false);
      setUploadProgress(null);
    }
  };

  const openGroupEditor = (group: GalleryGroup) => {
    setEditingGroup({
      id: group.id,
      name: group.name,
      categoryId: group.categoryId,
      overlayTitle: group.overlayTitle,
      overlaySubtitle: group.overlaySubtitle,
      isVisible: group.isVisible,
      isPublished: group.isPublished,
    });
  };

  const saveGroup = async () => {
    if (!editingGroup) return;
    if (!editingGroup.name.trim()) {
      toast.error("Group name cannot be empty");
      return;
    }

    setSaving(true);
    try {
      await crmApi.put(`/cms/gallery/groups/${editingGroup.id}`, {
        name: editingGroup.name.trim(),
        categoryId: editingGroup.categoryId,
        overlayTitle: editingGroup.overlayTitle,
        overlaySubtitle: editingGroup.overlaySubtitle,
        isVisible: editingGroup.isVisible,
        isPublished: editingGroup.isPublished,
      });
      setEditingGroup(null);
      toast.success("Gallery group updated");
      await loadData();
    } catch (error) {
      toast.error(getErrorMessage(error) || "Failed to update gallery group");
    } finally {
      setSaving(false);
    }
  };

  const toggleGroupState = async (
    group: GalleryGroup,
    field: "isVisible" | "isPublished",
  ) => {
    try {
      await crmApi.put(`/cms/gallery/groups/${group.id}`, {
        [field]: !group[field],
      });
      await loadData();
    } catch (error) {
      toast.error(getErrorMessage(error) || "Failed to update gallery group");
    }
  };

  const deleteGroup = async (group: GalleryGroup) => {
    if (!window.confirm(`Delete "${group.name}" and all ${group.images.length} images in it?`)) {
      return;
    }
    try {
      await crmApi.delete(`/cms/gallery/groups/${group.id}`);
      toast.success("Gallery group deleted");
      await loadData();
    } catch (error) {
      toast.error(getErrorMessage(error) || "Failed to delete gallery group");
    }
  };

  const deleteSelectedGroups = async () => {
    if (
      selectedGroupIds.length === 0 ||
      !window.confirm(`Delete ${selectedGroupIds.length} selected groups and all their images?`)
    ) {
      return;
    }
    setSaving(true);
    try {
      await crmApi.delete("/cms/gallery/groups/bulk", { data: { ids: selectedGroupIds } });
      toast.success(`${selectedGroupIds.length} gallery groups deleted`);
      await loadData();
    } catch (error) {
      toast.error(getErrorMessage(error) || "Failed to delete selected groups");
    } finally {
      setSaving(false);
    }
  };

  const openImageEditor = (image: ManagedGalleryImage) => {
    setEditingImage({
      ...image,
      preview: contentImageUrl(image.image),
      file: null,
    });
  };

  const closeImageEditor = () => {
    if (editingImage?.preview.startsWith("blob:")) {
      URL.revokeObjectURL(editingImage.preview);
    }
    setEditingImage(null);
  };

  const saveImage = async () => {
    if (!editingImage) return;
    if (!editingImage.title.trim()) {
      toast.error("Image title cannot be empty");
      return;
    }

    const formData = new FormData();
    formData.append("title", editingImage.title.trim());
    formData.append("description", editingImage.description);
    formData.append("displayOrder", String(editingImage.displayOrder));
    formData.append("isVisible", String(editingImage.isVisible));
    formData.append("isPublished", String(editingImage.isPublished));
    if (editingImage.file) formData.append("image", editingImage.file);

    setSaving(true);
    try {
      await crmApi.put(`/cms/gallery/images/${editingImage.id}`, formData);
      closeImageEditor();
      toast.success("Gallery image updated");
      await loadData();
    } catch (error) {
      toast.error(getErrorMessage(error) || "Failed to update gallery image");
    } finally {
      setSaving(false);
    }
  };

  const toggleImageState = async (
    image: ManagedGalleryImage,
    field: "isVisible" | "isPublished",
  ) => {
    try {
      await crmApi.put(`/cms/gallery/images/${image.id}`, {
        [field]: !image[field],
      });
      await loadData();
    } catch (error) {
      toast.error(getErrorMessage(error) || "Failed to update gallery image");
    }
  };

  const deleteImage = async (image: ManagedGalleryImage) => {
    if (!window.confirm(`Delete "${image.title}"?`)) return;
    try {
      await crmApi.delete(`/cms/gallery/images/${image.id}`);
      toast.success("Gallery image deleted");
      await loadData();
    } catch (error) {
      toast.error(getErrorMessage(error) || "Failed to delete gallery image");
    }
  };

  const deleteSelectedImages = async () => {
    if (
      selectedImageIds.length === 0 ||
      !window.confirm(`Delete ${selectedImageIds.length} selected images?`)
    ) {
      return;
    }
    setSaving(true);
    try {
      await crmApi.delete("/cms/gallery/images/bulk", {
        data: { ids: selectedImageIds },
      });
      toast.success(`${selectedImageIds.length} images deleted`);
      await loadData();
    } catch (error) {
      toast.error(getErrorMessage(error) || "Failed to delete selected images");
    } finally {
      setSaving(false);
    }
  };

  const toggleImageSelection = (id: number) => {
    setSelectedImageIds((current) =>
      current.includes(id) ? current.filter((selected) => selected !== id) : [...current, id],
    );
  };

  const toggleGroupSelection = (id: number) => {
    setSelectedGroupIds((current) =>
      current.includes(id) ? current.filter((selected) => selected !== id) : [...current, id],
    );
  };

  const toggleCategoryPublished = async (category: GalleryCategory) => {
    try {
      await crmApi.put(`/cms/gallery/categories/${category.id}`, {
        isPublished: !category.isPublished,
      });
      await loadData();
    } catch (error) {
      toast.error(getErrorMessage(error) || "Failed to update gallery category");
    }
  };

  const reorderCategories = async (sourceId: number, targetId: number) => {
    const from = categories.findIndex((category) => category.id === sourceId);
    const to = categories.findIndex((category) => category.id === targetId);
    if (from < 0 || to < 0 || from === to) return;
    const reordered = moveItem(categories, from, to);
    setCategories(reordered.map((category, displayOrder) => ({ ...category, displayOrder })));
    try {
      await crmApi.put("/cms/gallery/categories/reorder", {
        ids: reordered.map((category) => category.id),
      });
    } catch (error) {
      toast.error(getErrorMessage(error) || "Failed to save category order");
      await loadData();
    }
  };

  const reorderGroups = async (sourceId: number, targetId: number) => {
    const categoryId = Number(categoryFilter);
    const ordered = groups
      .filter((group) => group.categoryId === categoryId)
      .sort((a, b) => a.displayOrder - b.displayOrder || a.id - b.id);
    const from = ordered.findIndex((group) => group.id === sourceId);
    const to = ordered.findIndex((group) => group.id === targetId);
    if (from < 0 || to < 0 || from === to) return;

    const reordered = moveItem(ordered, from, to);
    setGroups((current) =>
      current.map((group) => {
        const order = reordered.findIndex((item) => item.id === group.id);
        return order < 0 ? group : { ...group, displayOrder: order };
      }),
    );
    try {
      await crmApi.put("/cms/gallery/groups/reorder", {
        categoryId,
        ids: reordered.map((group) => group.id),
      });
    } catch (error) {
      toast.error(getErrorMessage(error) || "Failed to save group order");
      await loadData();
    }
  };

  const reorderImages = async (group: GalleryGroup, sourceId: number, targetId: number) => {
    const from = group.images.findIndex((image) => image.id === sourceId);
    const to = group.images.findIndex((image) => image.id === targetId);
    if (from < 0 || to < 0 || from === to) return;

    const reordered = moveItem(group.images, from, to);
    setGroups((current) =>
      current.map((item) =>
        item.id === group.id
          ? {
              ...item,
              images: reordered.map((image, displayOrder) => ({
                ...image,
                displayOrder,
              })),
            }
          : item,
      ),
    );
    try {
      await crmApi.put("/cms/gallery/images/reorder", {
        groupId: group.id,
        ids: reordered.map((image) => image.id),
      });
    } catch (error) {
      toast.error(getErrorMessage(error) || "Failed to save image order");
      await loadData();
    }
  };

  const visibleGroups = groups.filter((group) => {
    const matchesCategory =
      categoryFilter === "all" || group.categoryId === Number(categoryFilter);
    const term = search.trim().toLowerCase();
    const matchesSearch =
      !term ||
      group.name.toLowerCase().includes(term) ||
      group.images.some(
        (image) =>
          image.title.toLowerCase().includes(term) ||
          image.description.toLowerCase().includes(term),
      );
    return matchesCategory && matchesSearch;
  }).sort(
    (a, b) =>
      a.categoryId - b.categoryId ||
      a.displayOrder - b.displayOrder ||
      a.id - b.id,
  );

  const groupPageSize = 12;
  const groupPageCount = Math.max(1, Math.ceil(visibleGroups.length / groupPageSize));
  const pagedGroups = visibleGroups.slice((groupPage - 1) * groupPageSize, groupPage * groupPageSize);
  const visibleImageIds = pagedGroups.flatMap((group) => group.images.map((image) => image.id));
  const selectedNewCategory = categories.find(
    (category) => String(category.id) === newGroupCategoryId,
  );
  const selectedEditingCategory = categories.find(
    (category) => category.id === editingGroup?.categoryId,
  );
  const isSuccessCategory = (category?: GalleryCategory) =>
    category?.name.toLowerCase() === "student success";

  useEffect(() => {
    setGroupPage(1);
    setSelectedGroupIds([]);
  }, [categoryFilter, search]);

  const chooseSection = (section: "photos" | "success" | "office") => {
    setManagementSection(section);
    if (section === "office") return;
    const categoryName = section === "photos" ? "photos" : "student success";
    const category = categories.find(
      (item) => item.name.toLowerCase() === categoryName,
    );
    setCategoryFilter(category ? String(category.id) : "all");
    if (category) setNewGroupCategoryId(String(category.id));
  };

  const sectionTabs = (
    <div className="flex flex-wrap gap-2" role="tablist" aria-label="Gallery management sections">
      {([
        ["photos", "Photos"],
        ["success", "Student Success"],
        ["office", "Our Office"],
      ] as const).map(([section, label]) => (
        <button
          key={section}
          type="button"
          role="tab"
          aria-selected={managementSection === section}
          onClick={() => chooseSection(section)}
          className={`rounded-lg px-4 py-2 text-sm font-semibold ${
            managementSection === section
              ? "bg-blue-600 text-white"
              : "border border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );

  if (managementSection === "office") {
    return (
      <Layout>
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold text-black">Gallery Management</h1>
            <p className="mt-1 text-gray-500">Manage office locations, categories, and photographs.</p>
          </div>
          {sectionTabs}
          <OfficeGalleryManagement />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-black">Gallery Management</h1>
            <p className="mt-1 text-gray-500">Manage categories, groups, and published images.</p>
          </div>
          {selectedImageIds.length > 0 && (
            <button
              type="button"
              onClick={deleteSelectedImages}
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 font-medium text-white hover:bg-red-700 disabled:opacity-60"
            >
              <Trash2 size={18} />
              Delete selected ({selectedImageIds.length})
            </button>
          )}
        </div>
        {sectionTabs}
        {selectedGroupIds.length > 0 && (
          <button
            type="button"
            onClick={deleteSelectedGroups}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-3 font-medium text-white hover:bg-red-700 disabled:opacity-60"
          >
            <Trash2 size={18} />
            Delete selected groups ({selectedGroupIds.length})
          </button>
        )}

        <section className="rounded-2xl border border-gray-200 bg-white p-5">
          <div className="mb-4 flex items-center gap-2">
            <FolderPlus className="text-blue-600" size={20} />
            <h2 className="text-lg font-semibold">Categories</h2>
          </div>
          <form onSubmit={addCategory} className="mb-4 flex flex-col gap-2 sm:flex-row">
            <input
              value={categoryName}
              onChange={(event) => setCategoryName(event.target.value)}
              placeholder="New category name"
              aria-label="New category name"
              className="min-w-0 flex-1 rounded-lg border border-gray-300 px-3 py-2"
            />
            <button
              type="submit"
              disabled={saving || !categoryName.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <Plus size={18} />
              Add category
            </button>
          </form>

          <div className="flex flex-wrap gap-2">
            {categories.map((category) => {
              const groupCount = groups.filter((group) => group.categoryId === category.id).length;
              return (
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
                  className="flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2"
                >
                  {editingCategoryId === category.id ? (
                    <>
                      <input
                        autoFocus
                        value={categoryDraft}
                        onChange={(event) => setCategoryDraft(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") {
                            event.preventDefault();
                            void saveCategory(category.id);
                          }
                        }}
                        className="w-40 rounded border border-gray-300 px-2 py-1 text-sm"
                        aria-label={`Edit ${category.name} category`}
                      />
                      <button
                        type="button"
                        onClick={() => void saveCategory(category.id)}
                        disabled={saving}
                        aria-label="Save category"
                        className="rounded p-1 text-green-700 hover:bg-green-100"
                      >
                        <Check size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingCategoryId(null)}
                        aria-label="Cancel category edit"
                        className="rounded p-1 text-gray-500 hover:bg-gray-200"
                      >
                        <X size={16} />
                      </button>
                    </>
                  ) : (
                    <>
                      <span className="text-sm font-medium">{category.name}</span>
                      <span className="text-xs text-gray-500">{groupCount} groups</span>
                      <button
                        type="button"
                        onClick={() => void toggleCategoryPublished(category)}
                        aria-label={category.isPublished ? "Unpublish category" : "Publish category"}
                        title={category.isPublished ? "Unpublish category" : "Publish category"}
                        className="rounded p-1 text-gray-600 hover:bg-white"
                      >
                        {category.isPublished ? <Eye size={15} /> : <EyeOff size={15} />}
                      </button>
                      <button
                        type="button"
                        disabled={category.isSystem}
                        onClick={() => {
                          setEditingCategoryId(category.id);
                          setCategoryDraft(category.name);
                        }}
                        aria-label={`Edit ${category.name}`}
                        title={category.isSystem ? "Default category names cannot be changed" : "Edit category"}
                        className="rounded p-1 text-blue-600 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Edit size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteCategory(category)}
                        disabled={category.isSystem || groupCount > 0}
                        aria-label={`Delete ${category.name}`}
                        title={
                          category.isSystem
                            ? "Default categories cannot be deleted"
                            : groupCount > 0
                              ? "Delete or move its groups first"
                              : "Delete category"
                        }
                        className="rounded p-1 text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Trash2 size={15} />
                      </button>
                    </>
                  )}
                </div>
              );
            })}
            {!loading && categories.length === 0 && (
              <p className="text-sm text-gray-500">No categories yet. Add one to create a group.</p>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-gray-200 bg-white p-5">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold">
            <ImagePlus className="text-blue-600" size={20} />
            Create group
          </h2>
          <form onSubmit={createGroup} className="space-y-4">
            <div className="grid gap-3 md:grid-cols-[1fr_240px]">
              <label className="text-sm font-medium">
                Group name
                <input
                  value={newGroupName}
                  onChange={(event) => setNewGroupName(event.target.value)}
                  placeholder="e.g. Student Achievements 2026"
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 font-normal"
                  required
                />
              </label>
              <label className="text-sm font-medium">
                Category
                <select
                  value={newGroupCategoryId}
                  onChange={(event) => setNewGroupCategoryId(event.target.value)}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 font-normal"
                  required
                  disabled={categories.length === 0}
                >
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {isSuccessCategory(selectedNewCategory) && (
              <div className="grid gap-3 md:grid-cols-2">
                <label className="text-sm font-medium">
                  First orange banner
                  <input
                    value={newOverlayTitle}
                    onChange={(event) => setNewOverlayTitle(event.target.value)}
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 font-normal"
                    maxLength={160}
                  />
                </label>
                <label className="text-sm font-medium">
                  Second orange banner
                  <input
                    value={newOverlaySubtitle}
                    onChange={(event) => setNewOverlaySubtitle(event.target.value)}
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 font-normal"
                    maxLength={160}
                  />
                </label>
              </div>
            )}

            <div
              onDragOver={(event) => {
                event.preventDefault();
                setDraggingFiles(true);
              }}
              onDragLeave={() => setDraggingFiles(false)}
              onDrop={(event) => {
                event.preventDefault();
                setDraggingFiles(false);
                addFiles(event.dataTransfer.files, setNewGroupFiles);
              }}
              className={`rounded-xl border-2 border-dashed p-5 text-center transition ${
                draggingFiles ? "border-blue-600 bg-blue-50" : "border-gray-300 bg-gray-50"
              }`}
            >
              <p className="font-medium">Drag and drop images here</p>
              <p className="my-2 text-sm text-gray-500">or</p>
              <button
                type="button"
                onClick={() => newGroupFileInput.current?.click()}
                className="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700"
              >
                Browse images
              </button>
              <input
                ref={newGroupFileInput}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                className="hidden"
                onChange={(event) => {
                  if (event.target.files) addFiles(event.target.files, setNewGroupFiles);
                  event.target.value = "";
                }}
              />
              <p className="mt-2 text-xs text-gray-500">
                Add up to 100 JPG, PNG, or WebP images; 10 MB each.
              </p>
            </div>

            {newGroupFiles.length > 0 && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                {newGroupFiles.map((item) => (
                  <div key={item.key} className="relative">
                    <img
                      src={item.preview}
                      alt={item.file.name}
                      className="h-28 w-full rounded-lg object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        removeQueuedFile(item.key, newGroupFiles, setNewGroupFiles)
                      }
                      disabled={saving}
                      aria-label={`Remove ${item.file.name}`}
                      className="absolute right-1 top-1 rounded-full bg-white/90 p-1 text-red-600"
                    >
                      <X size={16} />
                    </button>
                    <p className="mt-1 truncate text-xs text-gray-600">{item.file.name}</p>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-5">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={newGroupVisible}
                  onChange={(event) => setNewGroupVisible(event.target.checked)}
                />
                Group visible
              </label>
              {isSuccessCategory(selectedEditingCategory) && (
                <div className="grid gap-3 md:grid-cols-2">
                  <label className="block text-sm font-medium">
                    First orange banner
                    <input
                      value={editingGroup.overlayTitle}
                      onChange={(event) =>
                        setEditingGroup({ ...editingGroup, overlayTitle: event.target.value })
                      }
                      maxLength={160}
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 font-normal"
                    />
                  </label>
                  <label className="block text-sm font-medium">
                    Second orange banner
                    <input
                      value={editingGroup.overlaySubtitle}
                      onChange={(event) =>
                        setEditingGroup({ ...editingGroup, overlaySubtitle: event.target.value })
                      }
                      maxLength={160}
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 font-normal"
                    />
                  </label>
                </div>
              )}
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={newGroupPublished}
                  onChange={(event) => setNewGroupPublished(event.target.checked)}
                />
                Publish group
              </label>
              {uploadProgress !== null && (
                <div className="w-full" aria-live="polite">
                  <div className="h-2 overflow-hidden rounded-full bg-gray-200">
                    <div
                      className="h-full bg-blue-600 transition-all"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                  <p className="mt-1 text-xs text-gray-500">Uploading {uploadProgress}%</p>
                </div>
              )}
              <button
                type="submit"
                disabled={saving || categories.length === 0}
                className="ml-auto inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                <Upload size={18} />
                {saving
                  ? "Saving..."
                  : `Create group${newGroupFiles.length ? ` and upload ${newGroupFiles.length} image${newGroupFiles.length === 1 ? "" : "s"}` : ""}`}
              </button>
            </div>
          </form>
        </section>

        <div className="grid gap-3 md:grid-cols-[240px_1fr]">
          <select
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            className="rounded-xl border border-gray-300 px-4 py-3"
            aria-label="Filter by gallery category"
          >
            <option value="all">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
          <div className="relative">
            <Search size={18} className="absolute left-4 top-4 text-gray-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search groups or images..."
              className="w-full rounded-xl border border-gray-300 py-3 pl-11 pr-4 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {visibleImageIds.length > 0 && (
          <label className="inline-flex items-center gap-2 text-sm text-gray-600">
            <input
              type="checkbox"
              checked={visibleImageIds.every((id) => selectedImageIds.includes(id))}
              onChange={() =>
                setSelectedImageIds((current) =>
                  visibleImageIds.every((id) => current.includes(id))
                    ? current.filter((id) => !visibleImageIds.includes(id))
                    : [...new Set([...current, ...visibleImageIds])],
                )
              }
            />
            Select all visible images
          </label>
        )}

        {loading ? (
          <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center text-gray-500">
            Loading gallery...
          </div>
        ) : visibleGroups.length === 0 ? (
          <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center text-gray-500">
            No gallery groups found.
          </div>
        ) : (
          <div className="space-y-4">
            <label className="inline-flex items-center gap-2 text-sm text-gray-600">
              <input
                type="checkbox"
                checked={pagedGroups.length > 0 && pagedGroups.every((group) => selectedGroupIds.includes(group.id))}
                onChange={() =>
                  setSelectedGroupIds((current) =>
                    pagedGroups.every((group) => current.includes(group.id))
                      ? current.filter((id) => !pagedGroups.some((group) => group.id === id))
                      : [...new Set([...current, ...pagedGroups.map((group) => group.id)])],
                  )
                }
              />
              Select groups on this page
            </label>
            {categoryFilter !== "all" && !search.trim() && (
              <p className="text-sm text-gray-500">
                Drag groups to change their order. Changes are saved automatically.
              </p>
            )}
            {pagedGroups.map((group) => {
              const expanded = expandedGroups.includes(group.id);
              const canReorderGroups = categoryFilter !== "all" && !search.trim();
              return (
                <section
                  key={group.id}
                  draggable={canReorderGroups}
                  onDragStart={(event) => {
                    if (!canReorderGroups) return;
                    setDraggedGroupId(group.id);
                    event.dataTransfer.effectAllowed = "move";
                    event.dataTransfer.setData("text/plain", String(group.id));
                  }}
                  onDragOver={(event) => {
                    if (draggedGroupId === null || draggedGroupId === group.id) return;
                    event.preventDefault();
                    setDragOverGroupId(group.id);
                  }}
                  onDragLeave={() => setDragOverGroupId(null)}
                  onDrop={(event) => {
                    event.preventDefault();
                    if (draggedGroupId !== null) {
                      void reorderGroups(draggedGroupId, group.id);
                    }
                    setDraggedGroupId(null);
                    setDragOverGroupId(null);
                  }}
                  onDragEnd={() => {
                    setDraggedGroupId(null);
                    setDragOverGroupId(null);
                  }}
                  className={`overflow-hidden rounded-2xl border bg-white transition ${
                    dragOverGroupId === group.id
                      ? "border-blue-500 ring-2 ring-blue-200"
                      : "border-gray-200"
                  } ${draggedGroupId === group.id ? "opacity-50" : ""}`}
                >
                  <div className="flex flex-col gap-3 p-4 md:flex-row md:items-center">
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <input
                        type="checkbox"
                        checked={selectedGroupIds.includes(group.id)}
                        onChange={() => toggleGroupSelection(group.id)}
                        aria-label={`Select ${group.name} group`}
                        className="h-4 w-4 rounded border-gray-300"
                      />
                      {canReorderGroups && (
                        <GripVertical className="shrink-0 cursor-grab text-gray-400" size={20} />
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedGroups((current) =>
                            expanded ? current.filter((id) => id !== group.id) : [...current, group.id],
                          )
                        }
                        aria-label={expanded ? "Collapse group" : "Expand group"}
                        className="shrink-0 rounded p-1 hover:bg-gray-100"
                      >
                        {expanded ? <ChevronDown size={20} /> : <ChevronRight size={20} />}
                      </button>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="truncate font-semibold text-gray-900">{group.name}</h3>
                          <span className="rounded-full bg-blue-50 px-2 py-1 text-xs text-blue-700">
                            {group.category.name}
                          </span>
                          <span className="text-xs text-gray-500">
                            {group.images.length} image{group.images.length === 1 ? "" : "s"}
                          </span>
                        </div>
                        <div className="mt-1 flex flex-wrap gap-2 text-xs">
                          <span className={group.isVisible ? "text-green-700" : "text-gray-500"}>
                            {group.isVisible ? "Visible" : "Hidden"}
                          </span>
                          <span className={group.isPublished ? "text-green-700" : "text-gray-500"}>
                            {group.isPublished ? "Published" : "Unpublished"}
                          </span>
                        </div>
                        {isSuccessCategory(categories.find((category) => category.id === group.categoryId)) && (
                          <p className="mt-1 truncate text-xs text-gray-500">
                            {group.overlayTitle} · {group.overlaySubtitle}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setUploadTarget(group.id);
                          additionalFileInput.current?.click();
                        }}
                        disabled={saving || (additionalFiles.length > 0 && uploadTarget !== group.id)}
                        className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm text-blue-700 hover:bg-blue-50 disabled:opacity-50"
                      >
                        <ImagePlus size={17} />
                        Add images
                      </button>
                      <button
                        type="button"
                        onClick={() => void toggleGroupState(group, "isVisible")}
                        aria-label={group.isVisible ? "Hide group" : "Show group"}
                        title={group.isVisible ? "Hide group" : "Show group"}
                        className="rounded-lg p-2 text-gray-600 hover:bg-gray-100"
                      >
                        {group.isVisible ? <Eye size={18} /> : <EyeOff size={18} />}
                      </button>
                      <button
                        type="button"
                        onClick={() => void toggleGroupState(group, "isPublished")}
                        aria-label={group.isPublished ? "Unpublish group" : "Publish group"}
                        title={group.isPublished ? "Unpublish group" : "Publish group"}
                        className={`rounded-lg p-2 hover:bg-gray-100 ${
                          group.isPublished ? "text-green-700" : "text-gray-500"
                        }`}
                      >
                        <Check size={18} />
                      </button>
                      <button
                        type="button"
                        onClick={() => openGroupEditor(group)}
                        aria-label="Edit group"
                        className="rounded-lg p-2 text-blue-600 hover:bg-blue-50"
                      >
                        <Edit size={18} />
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteGroup(group)}
                        aria-label="Delete group"
                        className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>

                  {expanded && (
                    <div className="border-t border-gray-100 bg-gray-50 p-4">
                      {isSuccessCategory(categories.find((category) => category.id === group.categoryId)) &&
                        group.images.length > 0 && (
                          <div className="mb-4">
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewGroupId((current) =>
                                  current === group.id ? null : group.id,
                                )
                              }
                              className="mb-3 inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium"
                            >
                              <Eye size={16} />
                              {previewGroupId === group.id ? "Hide collage preview" : "Preview collage"}
                            </button>
                            {previewGroupId === group.id && (
                              <div className="rounded-xl border border-gray-200 bg-white p-3">
                                <Successstories groups={[group]} />
                              </div>
                            )}
                          </div>
                        )}
                      {group.images.length === 0 ? (
                        <p className="text-sm text-gray-500">No images in this group yet.</p>
                      ) : (
                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                          {group.images.map((image) => (
                            <article
                              key={image.id}
                              draggable={group.images.length > 1}
                              onDragStart={(event) => {
                                event.stopPropagation();
                                setDraggedImageId(image.id);
                                event.dataTransfer.effectAllowed = "move";
                                event.dataTransfer.setData("text/plain", String(image.id));
                              }}
                              onDragOver={(event) => {
                                if (draggedImageId === null || draggedImageId === image.id) return;
                                event.preventDefault();
                                event.stopPropagation();
                                setDragOverImageId(image.id);
                              }}
                              onDragLeave={() => setDragOverImageId(null)}
                              onDrop={(event) => {
                                if (draggedImageId !== null) {
                                  event.preventDefault();
                                  event.stopPropagation();
                                  void reorderImages(group, draggedImageId, image.id);
                                }
                                setDraggedImageId(null);
                                setDragOverImageId(null);
                              }}
                              onDragEnd={(event) => {
                                event.stopPropagation();
                                setDraggedImageId(null);
                                setDragOverImageId(null);
                              }}
                              className={`overflow-hidden rounded-xl border bg-white transition ${
                                dragOverImageId === image.id
                                  ? "border-blue-500 ring-2 ring-blue-200"
                                  : "border-gray-200"
                              } ${draggedImageId === image.id ? "opacity-50" : ""}`}
                            >
                              <div className="relative">
                                <img
                                  src={contentImageUrl(image.image)}
                                  alt={image.title}
                                  className="h-40 w-full object-cover"
                                />
                                <input
                                  type="checkbox"
                                  checked={selectedImageIds.includes(image.id)}
                                  onChange={() => toggleImageSelection(image.id)}
                                  aria-label={`Select ${image.title}`}
                                  className="absolute left-2 top-2 h-4 w-4 rounded border-gray-300 bg-white"
                                />
                                <span className="absolute right-2 top-2 rounded bg-black/60 px-2 py-1 text-xs text-white">
                                  <GripVertical className="inline" size={14} /> {image.displayOrder + 1}
                                </span>
                              </div>
                              <div className="p-3">
                                <p className="truncate font-medium text-gray-900">{image.title}</p>
                                {image.description && (
                                  <p className="mt-1 truncate text-xs text-gray-500">
                                    {image.description}
                                  </p>
                                )}
                                <div className="mt-2 flex items-center justify-between gap-2">
                                  <div className="flex gap-1 text-xs">
                                    <span className={image.isVisible ? "text-green-700" : "text-gray-500"}>
                                      {image.isVisible ? "Visible" : "Hidden"}
                                    </span>
                                    <span className="text-gray-300">·</span>
                                    <span className={image.isPublished ? "text-green-700" : "text-gray-500"}>
                                      {image.isPublished ? "Published" : "Unpublished"}
                                    </span>
                                  </div>
                                  <div className="flex">
                                    <button
                                      type="button"
                                      onClick={() => void toggleImageState(image, "isVisible")}
                                      aria-label={image.isVisible ? "Hide image" : "Show image"}
                                      title={image.isVisible ? "Hide image" : "Show image"}
                                      className="rounded p-1.5 text-gray-600 hover:bg-gray-100"
                                    >
                                      {image.isVisible ? <Eye size={16} /> : <EyeOff size={16} />}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => void toggleImageState(image, "isPublished")}
                                      aria-label={image.isPublished ? "Unpublish image" : "Publish image"}
                                      title={image.isPublished ? "Unpublish image" : "Publish image"}
                                      className={`rounded p-1.5 hover:bg-gray-100 ${
                                        image.isPublished ? "text-green-700" : "text-gray-500"
                                      }`}
                                    >
                                      <Check size={16} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => openImageEditor(image)}
                                      aria-label="Edit image"
                                      className="rounded p-1.5 text-blue-600 hover:bg-blue-50"
                                    >
                                      <Edit size={16} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => void deleteImage(image)}
                                      aria-label="Delete image"
                                      className="rounded p-1.5 text-red-600 hover:bg-red-50"
                                    >
                                      <Trash2 size={16} />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </article>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </section>
              );
            })}
            {groupPageCount > 1 && (
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setGroupPage((current) => Math.max(1, current - 1))}
                  disabled={groupPage === 1}
                  className="rounded-lg border px-3 py-2 disabled:opacity-40"
                >
                  Previous
                </button>
                <span className="text-sm text-gray-600">
                  Page {groupPage} of {groupPageCount}
                </span>
                <button
                  type="button"
                  onClick={() => setGroupPage((current) => Math.min(groupPageCount, current + 1))}
                  disabled={groupPage === groupPageCount}
                  className="rounded-lg border px-3 py-2 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        )}

        <input
          ref={additionalFileInput}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="hidden"
          onChange={(event) => {
            if (event.target.files) addFiles(event.target.files, setAdditionalFiles);
            event.target.value = "";
          }}
        />

        {additionalFiles.length > 0 && uploadTarget !== null && (
          <section className="rounded-2xl border border-blue-200 bg-blue-50 p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-semibold">
                Add {additionalFiles.length} image{additionalFiles.length === 1 ? "" : "s"} to{" "}
                {groups.find((group) => group.id === uploadTarget)?.name || "group"}
              </h2>
              <button
                type="button"
                onClick={() => {
                  clearQueue(additionalFiles, setAdditionalFiles);
                  setUploadTarget(null);
                }}
                disabled={saving}
                aria-label="Cancel additional image upload"
                className="rounded p-1 text-gray-500 hover:bg-blue-100"
              >
                <X size={18} />
              </button>
            </div>
            <div className="mb-4 grid grid-cols-3 gap-3 sm:grid-cols-6 lg:grid-cols-8">
              {additionalFiles.map((item) => (
                <div key={item.key} className="relative">
                  <img
                    src={item.preview}
                    alt={item.file.name}
                    className="h-24 w-full rounded-lg object-cover"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      removeQueuedFile(item.key, additionalFiles, setAdditionalFiles)
                    }
                    disabled={saving}
                    aria-label={`Remove ${item.file.name}`}
                    className="absolute right-1 top-1 rounded-full bg-white/90 p-1 text-red-600"
                  >
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              {uploadProgress !== null && (
                <div className="w-full" aria-live="polite">
                  <div className="h-2 overflow-hidden rounded-full bg-gray-200">
                    <div
                      className="h-full bg-blue-600 transition-all"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                  <p className="mt-1 text-xs text-gray-500">Uploading {uploadProgress}%</p>
                </div>
              )}
              <button
                type="button"
                onClick={uploadMoreImages}
                disabled={saving}
                className="ml-auto inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-60"
              >
                <Upload size={17} />
                {saving ? "Uploading..." : "Upload images"}
              </button>
            </div>
          </section>
        )}

        {categoryFilter !== "all" && categoryFilter && (
          <p className="text-xs text-gray-500">
            Groups are ordered within the selected category. Clear search to drag and reorder them.
          </p>
        )}

      </div>

      {editingGroup && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-bold">Edit gallery group</h2>
              <button
                type="button"
                onClick={() => setEditingGroup(null)}
                aria-label="Close group editor"
              >
                <X />
              </button>
            </div>
            <div className="space-y-4">
              <label className="block text-sm font-medium">
                Group name
                <input
                  value={editingGroup.name}
                  onChange={(event) =>
                    setEditingGroup({ ...editingGroup, name: event.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 font-normal"
                />
              </label>
              <label className="block text-sm font-medium">
                Category
                <select
                  value={editingGroup.categoryId}
                  onChange={(event) =>
                    setEditingGroup({
                      ...editingGroup,
                      categoryId: Number(event.target.value),
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 font-normal"
                >
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={editingGroup.isVisible}
                  onChange={(event) =>
                    setEditingGroup({ ...editingGroup, isVisible: event.target.checked })
                  }
                />
                Group visible
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={editingGroup.isPublished}
                  onChange={(event) =>
                    setEditingGroup({ ...editingGroup, isPublished: event.target.checked })
                  }
                />
                Group published
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingGroup(null)}
                  className="rounded-lg border border-gray-300 px-4 py-2"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void saveGroup()}
                  disabled={saving}
                  className="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white disabled:opacity-50"
                >
                  Save group
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {editingImage && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-bold">Edit gallery image</h2>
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
                  Replace image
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
                      if (editingImage.preview.startsWith("blob:")) {
                        URL.revokeObjectURL(editingImage.preview);
                      }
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
                    onChange={(event) =>
                      setEditingImage({ ...editingImage, title: event.target.value })
                    }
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
                <label className="block text-sm font-medium">
                  Display order
                  <input
                    type="number"
                    min={0}
                    value={editingImage.displayOrder}
                    onChange={(event) =>
                      setEditingImage({
                        ...editingImage,
                        displayOrder: Number(event.target.value),
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 font-normal"
                  />
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={editingImage.isVisible}
                    onChange={(event) =>
                      setEditingImage({ ...editingImage, isVisible: event.target.checked })
                    }
                  />
                  Image visible
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={editingImage.isPublished}
                    onChange={(event) =>
                      setEditingImage({ ...editingImage, isPublished: event.target.checked })
                    }
                  />
                  Image published
                </label>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={closeImageEditor}
                className="rounded-lg border border-gray-300 px-4 py-2"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void saveImage()}
                disabled={saving}
                className="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white disabled:opacity-50"
              >
                Save image
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
