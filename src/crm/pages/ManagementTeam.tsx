import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type FormEvent,
} from "react";
import {
  Check,
  Edit,
  Eye,
  EyeOff,
  GripVertical,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import type { ManagementTeamMember } from "@/lib/types/ManagementTeam";
import { managementTeamImageUrl } from "@/lib/managementTeamImage";
import crmApi from "@/services/crmApi";
import Layout from "../components/Layout";

type MemberForm = {
  id?: number;
  name: string;
  designation: string;
  department: string;
  experience: string;
  location: string;
  displayOrder: number;
  isPublished: boolean;
  file: File | null;
  preview: string;
};

function getErrorMessage(error: unknown) {
  return isAxiosError<{ message?: string }>(error)
    ? error.response?.data?.message
    : undefined;
}

function emptyForm(displayOrder: number): MemberForm {
  return {
    name: "",
    designation: "",
    department: "",
    experience: "",
    location: "",
    displayOrder,
    isPublished: false,
    file: null,
    preview: "",
  };
}

export default function ManagementTeam() {
  const [members, setMembers] = useState<ManagementTeamMember[]>([]);
  const [search, setSearch] = useState("");
  const [designationFilter, setDesignationFilter] = useState("all");
  const [publicationFilter, setPublicationFilter] = useState("all");
  const [form, setForm] = useState<MemberForm | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [draggedId, setDraggedId] = useState<number | null>(null);
  const [overId, setOverId] = useState<number | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const formRef = useRef(form);
  formRef.current = form;

  useEffect(
    () => () => {
      if (formRef.current?.preview.startsWith("blob:")) {
        URL.revokeObjectURL(formRef.current.preview);
      }
    },
    []
  );

  const loadMembers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await crmApi.get<ManagementTeamMember[]>("/cms/management-team");
      setMembers(data);
    } catch (error) {
      toast.error(getErrorMessage(error) || "Failed to load management team");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMembers();
  }, [loadMembers]);

  const designations = useMemo(
    () => [...new Set(members.map((member) => member.designation).filter(Boolean))].sort(),
    [members]
  );
  const filteredMembers = useMemo(() => {
    const query = search.trim().toLowerCase();
    return members.filter((member) => {
      const matchesSearch =
        !query ||
        [
          member.name,
          member.designation,
          member.department,
          member.experience,
          member.location,
        ].some((value) => value.toLowerCase().includes(query));
      const matchesDesignation =
        designationFilter === "all" || member.designation === designationFilter;
      const matchesPublication =
        publicationFilter === "all" ||
        String(member.isPublished) === publicationFilter;
      return matchesSearch && matchesDesignation && matchesPublication;
    });
  }, [designationFilter, members, publicationFilter, search]);
  const hasFilters =
    Boolean(search.trim()) ||
    designationFilter !== "all" ||
    publicationFilter !== "all";

  const openCreate = () => setForm(emptyForm(members.length));
  const openEdit = (member: ManagementTeamMember) => {
    setForm({
      ...member,
      file: null,
      preview: managementTeamImageUrl(member.image),
    });
  };

  const closeForm = () => {
    if (form?.preview.startsWith("blob:")) {
      URL.revokeObjectURL(form.preview);
    }
    setForm(null);
  };

  const submitForm = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form) return;
    if (!form.id && !form.file) {
      toast.error("Choose a profile photograph");
      return;
    }

    setSaving(true);
    try {
      const formData = new FormData();
      formData.append("name", form.name);
      formData.append("designation", form.designation);
      formData.append("department", form.department);
      formData.append("experience", form.experience);
      formData.append("location", form.location);
      formData.append("displayOrder", String(form.displayOrder));
      formData.append("isPublished", String(form.isPublished));
      if (form.file) formData.append("image", form.file);

      if (form.id) {
        await crmApi.put(`/cms/management-team/${form.id}`, formData);
        toast.success("Team member updated");
      } else {
        await crmApi.post("/cms/management-team", formData);
        toast.success("Team member added");
      }
      closeForm();
      await loadMembers();
    } catch (error) {
      toast.error(getErrorMessage(error) || "Failed to save team member");
    } finally {
      setSaving(false);
    }
  };

  const togglePublished = async (member: ManagementTeamMember) => {
    try {
      await crmApi.put(`/cms/management-team/${member.id}`, {
        isPublished: !member.isPublished,
      });
      toast.success(
        member.isPublished ? "Team member unpublished" : "Team member published"
      );
      await loadMembers();
    } catch (error) {
      toast.error(getErrorMessage(error) || "Failed to update publication status");
    }
  };

  const deleteMember = async (member: ManagementTeamMember) => {
    if (!window.confirm(`Delete ${member.name} from the management team?`)) return;
    try {
      await crmApi.delete(`/cms/management-team/${member.id}`);
      toast.success("Team member deleted");
      await loadMembers();
    } catch (error) {
      toast.error(getErrorMessage(error) || "Failed to delete team member");
    }
  };

  const saveOrder = async (orderedMembers: ManagementTeamMember[]) => {
    try {
      const { data } = await crmApi.put<ManagementTeamMember[]>(
        "/cms/management-team/reorder",
        { ids: orderedMembers.map((member) => member.id) }
      );
      setMembers(data);
      toast.success("Management team order saved");
    } catch (error) {
      toast.error(getErrorMessage(error) || "Failed to save team order");
      await loadMembers();
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>, targetId: number) => {
    event.preventDefault();
    const sourceId = Number(event.dataTransfer.getData("text/plain")) || draggedId;
    setDraggedId(null);
    setOverId(null);
    if (!sourceId || sourceId === targetId || hasFilters) return;

    const next = [...members];
    const sourceIndex = next.findIndex((member) => member.id === sourceId);
    const targetIndex = next.findIndex((member) => member.id === targetId);
    if (sourceIndex < 0 || targetIndex < 0) return;

    const [moved] = next.splice(sourceIndex, 1);
    next.splice(targetIndex, 0, moved);
    const ordered = next.map((member, displayOrder) => ({
      ...member,
      displayOrder,
    }));
    setMembers(ordered);
    void saveOrder(ordered);
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-black">Management Team</h1>
            <p className="mt-1 text-gray-500">
              Manage the people shown in the public About Us section.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
          >
            <Plus size={18} />
            Add team member
          </button>
        </div>

        <div className="grid gap-3 md:grid-cols-[1fr_240px_200px]">
          <div className="relative">
            <Search
              size={18}
              className="absolute left-4 top-4 text-gray-400"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name or role..."
              className="w-full rounded-xl border border-gray-300 py-3 pl-11 pr-4 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <select
            value={designationFilter}
            onChange={(event) => setDesignationFilter(event.target.value)}
            className="rounded-xl border border-gray-300 px-4 py-3"
            aria-label="Filter by designation"
          >
            <option value="all">All designations</option>
            {designations.map((designation) => (
              <option key={designation} value={designation}>
                {designation}
              </option>
            ))}
          </select>
          <select
            value={publicationFilter}
            onChange={(event) => setPublicationFilter(event.target.value)}
            className="rounded-xl border border-gray-300 px-4 py-3"
            aria-label="Filter by publication status"
          >
            <option value="all">All statuses</option>
            <option value="true">Published</option>
            <option value="false">Unpublished</option>
          </select>
        </div>

        {hasFilters && (
          <p className="rounded-lg bg-blue-50 px-4 py-3 text-sm text-blue-800">
            Clear the search and filters to drag and reorder the complete team.
          </p>
        )}

        {loading ? (
          <p className="py-10 text-center text-gray-500">Loading team members...</p>
        ) : filteredMembers.length === 0 ? (
          <p className="py-10 text-center text-gray-500">No team members found.</p>
        ) : (
          <div className="grid gap-x-6 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
            {filteredMembers.map((member) => (
              <div
                key={member.id}
                draggable={!hasFilters && !saving}
                onDragStart={(event) => {
                  if (hasFilters) return;
                  event.dataTransfer.effectAllowed = "move";
                  event.dataTransfer.setData("text/plain", String(member.id));
                  setDraggedId(member.id);
                }}
                onDragOver={(event) => {
                  if (hasFilters) return;
                  event.preventDefault();
                  setOverId(member.id);
                }}
                onDragLeave={() => setOverId(null)}
                onDrop={(event) => handleDrop(event, member.id)}
                onDragEnd={() => {
                  setDraggedId(null);
                  setOverId(null);
                }}
                className={`relative rounded-2xl border bg-white p-5 text-center shadow-md transition ${
                  draggedId === member.id
                    ? "scale-[0.98] opacity-50"
                    : overId === member.id
                      ? "border-blue-500 ring-2 ring-blue-200"
                      : "border-gray-200"
                } ${hasFilters ? "" : "cursor-grab active:cursor-grabbing"}`}
              >
                <div className="mb-2 flex items-center justify-between text-xs text-gray-500">
                  <span className="inline-flex items-center gap-1">
                    <GripVertical size={16} />
                    Order {member.displayOrder + 1}
                  </span>
                  <span
                    className={`rounded-full px-2 py-1 font-semibold ${
                      member.isPublished
                        ? "bg-green-100 text-green-700"
                        : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {member.isPublished ? "Published" : "Unpublished"}
                  </span>
                </div>
                <div className="mx-auto mb-4 h-[200px] w-[200px] max-w-full overflow-hidden rounded-[15px] shadow">
                  <img
                    src={managementTeamImageUrl(member.image)}
                    alt={member.name}
                    className="h-full w-full object-cover"
                    draggable={false}
                  />
                </div>
                <h2 className="text-lg font-semibold uppercase text-gray-800">
                  {member.name}
                </h2>
                <p className="mt-1 text-sm font-medium uppercase text-red-600">
                  {member.designation}
                </p>
                <p className="mt-1 min-h-5 text-sm text-gray-600">
                  {[member.department, member.experience, member.location]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                <div className="mt-4 flex justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(member)}
                    aria-label={`Edit ${member.name}`}
                    className="rounded-lg p-2 text-blue-600 hover:bg-blue-50"
                  >
                    <Edit size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={() => void togglePublished(member)}
                    aria-label={member.isPublished ? "Unpublish member" : "Publish member"}
                    className="rounded-lg p-2 text-gray-600 hover:bg-gray-100"
                  >
                    {member.isPublished ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteMember(member)}
                    aria-label={`Delete ${member.name}`}
                    className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {form && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <form
            onSubmit={submitForm}
            className="my-8 w-full max-w-3xl rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-bold">
                {form.id ? "Edit team member" : "Add team member"}
              </h2>
              <button type="button" onClick={closeForm} aria-label="Close form">
                <X />
              </button>
            </div>

            <div className="grid gap-6 md:grid-cols-[200px_1fr]">
              <div>
                <div className="flex h-[200px] items-center justify-center overflow-hidden rounded-xl bg-gray-100">
                  {form.preview ? (
                    <img
                      src={form.preview}
                      alt={`${form.name || "Team member"} preview`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="px-4 text-center text-sm text-gray-500">
                      Profile photograph preview
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => fileInput.current?.click()}
                  className="mt-3 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium hover:bg-gray-50"
                >
                  {form.file ? "Replace photograph" : "Upload photograph"}
                </button>
                <input
                  ref={fileInput}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (!file) return;
                    if (!file.type.startsWith("image/")) {
                      toast.error("Choose an image file");
                      return;
                    }
                    if (form.preview.startsWith("blob:")) {
                      URL.revokeObjectURL(form.preview);
                    }
                    setForm({
                      ...form,
                      file,
                      preview: URL.createObjectURL(file),
                    });
                    event.target.value = "";
                  }}
                />
              </div>

              <div className="grid content-start gap-3 sm:grid-cols-2">
                <label className="text-sm font-medium sm:col-span-2">
                  Full name
                  <input
                    required
                    value={form.name}
                    onChange={(event) =>
                      setForm({ ...form, name: event.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 font-normal"
                  />
                </label>
                <label className="text-sm font-medium">
                  Designation
                  <input
                    required
                    value={form.designation}
                    onChange={(event) =>
                      setForm({ ...form, designation: event.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 font-normal"
                  />
                </label>
                <label className="text-sm font-medium">
                  Department / Role
                  <input
                    value={form.department}
                    onChange={(event) =>
                      setForm({ ...form, department: event.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 font-normal"
                  />
                </label>
                <label className="text-sm font-medium">
                  Experience
                  <input
                    value={form.experience}
                    onChange={(event) =>
                      setForm({ ...form, experience: event.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 font-normal"
                  />
                </label>
                <label className="text-sm font-medium">
                  Location
                  <input
                    value={form.location}
                    onChange={(event) =>
                      setForm({ ...form, location: event.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 font-normal"
                  />
                </label>
                <label className="text-sm font-medium">
                  Display order
                  <input
                    type="number"
                    min="0"
                    value={form.displayOrder}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        displayOrder: Number(event.target.value),
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 font-normal"
                  />
                </label>
                <label className="flex items-center gap-2 self-end pb-2 text-sm font-medium">
                  <input
                    type="checkbox"
                    checked={form.isPublished}
                    onChange={(event) =>
                      setForm({ ...form, isPublished: event.target.checked })
                    }
                  />
                  Published on website
                </label>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={closeForm}
                className="rounded-xl border border-gray-300 px-4 py-2"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2 font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                <Check size={18} />
                {saving ? "Saving..." : form.id ? "Save changes" : "Add member"}
              </button>
            </div>
          </form>
        </div>
      )}
    </Layout>
  );
}
