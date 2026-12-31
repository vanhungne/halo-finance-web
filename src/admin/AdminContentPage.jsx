import { lazy, Suspense, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { EyeOff, FileText, Globe, Plus } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { createAdminBlogApi, deleteAdminBlogApi, getAdminBlogContentApi, getAdminBlogDetailApi, getAdminBlogListApi, getAdminBlogStatisticApi, setAdminBlogPublicationApi, updateAdminBlogApi } from "../services/admin";
import { getDefaultCategoryApi } from "../services/category";
import AdminBlogDossier from "./AdminBlogDossier";
import AdminNoAccess from "./AdminNoAccess";
import { AdminCommandResult, AdminListState, AdminMetrics, AdminModal, AdminPagination, AdminPanel, AdminReasonDialog, AdminSearchBox, AdminSelectFilter, AdminStatusBadge } from "./AdminPrimitives";
import { AdminPageHeader, AdminState } from "./AdminState";
import { canEditVisually, collectAdminBlogSource } from "./adminBlogContent";
import { adminQueryKey, parseAdminLimit } from "./adminQueryClient";
import { useAdminAccess } from "./useAdminAccess";
import { useAdminCommand } from "./useAdminCommand";
import { totalPagesOf, useAdminText, writeFilters } from "./useAdminText";

const AdminRichText = lazy(() => import("./AdminRichText"));
const emptyPost = { Title: "", ContentHtml: "", ContentJson: "{}", IsPublished: false, ThumbnailUrl: "", CategoryId: "", Reason: "" };

export default function AdminContentPage() {
  const { x, number, date } = useAdminText();
  const { actorId, canRead, can } = useAdminAccess();
  const enabled = canRead("admin.content.read");
  const [params, setParams] = useSearchParams();
  const set = (changes) => writeFilters(setParams, changes);
  const page = /^[1-9]\d{0,3}$/.test(params.get("page") ?? "") ? Number(params.get("page")) : 1;
  const status = ["Published", "Private"].includes(params.get("status")) ? params.get("status") : "All";
  const filters = { Search: params.get("keyword") ?? "", Status: status, IsAscending: false, PageIndex: page, PageSize: parseAdminLimit(params.get("size"), 20) };
  const on = Boolean(actorId && enabled);
  const list = useQuery({ queryKey: adminQueryKey(actorId ?? "anonymous", "content", filters), queryFn: ({ signal }) => getAdminBlogListApi(filters, { signal }), enabled: on });
  const stats = useQuery({ queryKey: adminQueryKey(actorId ?? "anonymous", "content-statistics"), queryFn: ({ signal }) => getAdminBlogStatisticApi({ signal }), enabled: on, staleTime: 60_000 });
  const mayCreate = can("admin.content.mutate", "create"); const mayEdit = can("admin.content.mutate", "update");
  const categories = useQuery({ queryKey: adminQueryKey(actorId ?? "anonymous", "content-categories"), queryFn: ({ signal }) => getDefaultCategoryApi({ signal }), enabled: Boolean(on && (mayCreate || mayEdit)), staleTime: 300_000 });
  const command = useAdminCommand(actorId);
  const [editor, setEditor] = useState(null);
  const [error, setError] = useState("");
  const [opening, setOpening] = useState("");
  const [publishing, setPublishing] = useState(null);
  const [removing, setRemoving] = useState(null);
  const posts = list.data?.items ?? [];
  const selected = params.get("blogId") || "";
  const locked = command.busy || command.blocked || Boolean(opening);
  const change = (changes) => setEditor((value) => ({ ...value, form: { ...value.form, ...changes } }));

  const create = () => { command.reset(); setError(""); setEditor({ blog: null, visual: true, form: emptyPost }); };
  const edit = async (row) => {
    command.reset(); setError(""); setOpening(row.id);
    try {
      const { blog, htmlLength, jsonLength } = await getAdminBlogDetailApi(row.id);
      const [html, json] = await Promise.all([collectAdminBlogSource(row.id, blog.version, "html", htmlLength, getAdminBlogContentApi), collectAdminBlogSource(row.id, blog.version, "json", jsonLength, getAdminBlogContentApi)]);
      setEditor({ blog, visual: canEditVisually(html, json), form: { Title: blog.title ?? "", ContentHtml: html, ContentJson: json || "{}", IsPublished: Boolean(blog.isPublished), ThumbnailUrl: blog.thumbnailUrl ?? "", CategoryId: blog.category?.id ?? blog.categoryId ?? "", Reason: "" } });
    } catch { setError(x("Không mở được bài viết để sửa. Hãy thử lại.", "The post could not be opened for editing. Try again.")); }
    finally { setOpening(""); }
  };
  const save = async () => {
    const { blog, form } = editor;
    let json;
    try { json = JSON.parse(form.ContentJson || "{}"); } catch { setError(x("Phần JSON chưa đúng định dạng.", "The JSON is not valid.")); return; }
    if (!form.ContentHtml.replace(/<(?!img)[^>]*>/g, "").trim()) { setError(x("Bài viết chưa có nội dung.", "The post is empty.")); return; }
    setError("");
    const payload = { ...form, ContentJson: json };
    // A new post is recorded under the admin who makes it.
    if (await command.run(blog ? { action: "BLOG_UPDATE", targetId: blog.id, version: blog.version, send: (c) => updateAdminBlogApi(blog.id, payload, c) }
      : { action: "BLOG_CREATE", targetId: actorId, version: "0", send: (c) => createAdminBlogApi(payload, c) })) setEditor(null);
  };
  const publish = async () => {
    const { blog, isPublished, reason } = publishing;
    if (await command.run({ action: "BLOG_SET_PUBLICATION", targetId: blog.id, version: blog.version, send: (c) => setAdminBlogPublicationApi(blog.id, { isPublished, reason: reason.trim() }, c) })) setPublishing(null);
  };
  const remove = async () => {
    const { blog, reason } = removing;
    if (await command.run({ action: "BLOG_DELETE", targetId: blog.id, version: blog.version, send: (c) => deleteAdminBlogApi(blog.id, { reason: reason.trim() }, c) })) { setRemoving(null); if (selected === blog.id) set({ blogId: "" }); }
  };
  const failed = command.state.status === "error" ? command.state.message : "";
  const dialogOpen = editor || publishing || removing;

  return <div className="admin-content">
    <AdminPageHeader title={x("Bài viết", "Posts")} description={x("Bài viết hiện trong ứng dụng. Bài chưa đăng chỉ quản trị viên xem được.", "Posts shown in the app. Unpublished ones are visible to administrators only.")}
      actions={enabled && mayCreate && <button type="button" className="admin-primary-button" disabled={locked} onClick={create}><Plus size={16} aria-hidden="true" />{x("Viết bài", "New post")}</button>} />
    {!enabled ? <AdminNoAccess /> : <>
      {!dialogOpen && <AdminCommandResult state={command.state} />}
      {!editor && error && <AdminState tone="danger" title={error} />}
      {stats.data && <AdminMetrics items={[{ label: x("Tổng bài viết", "All posts"), icon: FileText, value: number(stats.data.totalBlogs) }, { label: x("Đã đăng", "Published"), icon: Globe, value: number(stats.data.publishedBlogs) }, { label: x("Chưa đăng", "Not published"), icon: EyeOff, value: number(stats.data.privateBlogs) }]} />}
      {selected && <AdminBlogDossier key={selected} actorId={actorId} blogId={selected} enabled={enabled} onClose={() => set({ blogId: "" })} />}
      <AdminPanel>
        <div className="admin-toolbar">
          <AdminSearchBox label={x("Tìm bài viết", "Find a post")} value={filters.Search} onChange={(keyword) => set({ keyword, page: "" })} placeholder={x("Tiêu đề", "Title")} />
          <AdminSelectFilter label={x("Trạng thái", "Status")} value={status} onChange={(value) => set({ status: value === "All" ? "" : value, page: "" })} options={[["All", x("Tất cả", "All")], ["Published", x("Đã đăng", "Published")], ["Private", x("Chưa đăng", "Not published")]]} />
        </div>
        <AdminListState query={list} count={posts.length} emptyTitle={x("Không có bài viết nào", "No posts")} emptyHelp={filters.Search || status !== "All" ? x("Thử đổi từ khoá hoặc trạng thái.", "Try another title or status.") : undefined} />
        {posts.length > 0 && <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>{x("Tiêu đề", "Title")}</th><th>{x("Danh mục", "Category")}</th><th>{x("Trạng thái", "Status")}</th><th>{x("Cập nhật", "Updated")}</th><th className="admin-actions">{x("Thao tác", "Actions")}</th></tr></thead><tbody>
          {posts.map((blog) => <tr key={blog.id}><td data-label={x("Tiêu đề", "Title")}><button type="button" className="admin-link-button" onClick={() => set({ blogId: blog.id })}>{blog.title || "—"}</button></td><td data-label={x("Danh mục", "Category")}>{blog.category?.name || "—"}</td>
            <td data-label={x("Trạng thái", "Status")}><AdminStatusBadge tone={blog.isPublished ? "success" : "neutral"}>{blog.isPublished ? x("Đã đăng", "Published") : x("Chưa đăng", "Not published")}</AdminStatusBadge></td><td data-label={x("Cập nhật", "Updated")} className="admin-nowrap">{date(blog.lastUpdatedTime)}</td>
            <td className="admin-actions"><div className="admin-row-actions">
              {can("admin.content.mutate", "publish") && <button type="button" className="admin-text-button" disabled={locked} onClick={() => { command.reset(); setPublishing({ blog, isPublished: !blog.isPublished, reason: "" }); }}>{blog.isPublished ? x("Gỡ bài", "Unpublish") : x("Đăng", "Publish")}</button>}
              {mayEdit && <button type="button" className="admin-text-button" disabled={locked} onClick={() => void edit(blog)}>{opening === blog.id ? x("Đang mở…", "Opening…") : x("Sửa", "Edit")}</button>}
              {can("admin.content.mutate", "delete") && <button type="button" className="admin-text-button admin-text-button-danger" disabled={locked} onClick={() => { command.reset(); setRemoving({ blog, reason: "" }); }}>{x("Xoá", "Delete")}</button>}
            </div></td></tr>)}
        </tbody></table></div>}
        {totalPagesOf(list.data, filters.PageSize) > 1 && <AdminPagination page={page} totalPages={totalPagesOf(list.data, filters.PageSize)} onFirst={() => set({ page: "" })} onPrevious={() => set({ page: page - 1 })} onNext={() => set({ page: page + 1 })} />}
      </AdminPanel>
    </>}
    {editor && <AdminModal open busy={command.busy} onClose={() => setEditor(null)} className="admin-command-dialog admin-post-dialog" labelledBy="admin-blog-editor-title"><form onSubmit={(event) => { event.preventDefault(); void save(); }}>
      <div className="admin-command-heading"><h2 id="admin-blog-editor-title">{editor.blog ? x("Sửa bài viết", "Edit post") : x("Viết bài mới", "New post")}</h2></div>
      <fieldset className="admin-editor-fields" disabled={command.busy}><div className="admin-form-grid">
        <label className="admin-search-label admin-form-wide"><span>{x("Tiêu đề", "Title")}</span><input data-initial-focus className="admin-search" maxLength={255} required value={editor.form.Title} onChange={(event) => change({ Title: event.target.value })} /></label>
        <label className="admin-search-label"><span>{x("Danh mục", "Category")}</span><select className="admin-search" required value={editor.form.CategoryId} onChange={(event) => change({ CategoryId: event.target.value })}><option value="">{x("Chọn danh mục", "Choose a category")}</option>{(categories.data?.items ?? []).map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
        <label className="admin-search-label"><span>{x("Ảnh bìa (địa chỉ https)", "Cover image (https address)")}</span><input className="admin-search" type="text" inputMode="url" pattern="(https://.+|halo-media:[0-9a-fA-F-]{36})" required value={editor.form.ThumbnailUrl} onChange={(event) => change({ ThumbnailUrl: event.target.value })} /></label>
        {editor.visual ? <div className="admin-search-label admin-form-wide"><span>{x("Nội dung", "Content")}</span><Suspense fallback={<p className="admin-editor-help">{x("Đang mở trình soạn thảo…", "Opening the editor…")}</p>}><AdminRichText key={editor.blog?.id ?? "new"} html={editor.form.ContentHtml} label={x("Nội dung bài viết", "Post content")} disabled={command.busy} onChange={({ html, json }) => change({ ContentHtml: html, ContentJson: JSON.stringify(json) })} /></Suspense></div>
          : <><AdminState title={x("Bài này chỉ sửa được ở dạng mã nguồn", "This post can only be edited as source")}>{x("Bài có phần trình bày mà trình soạn thảo không giữ được. Sửa cả hai ô để nội dung khớp nhau.", "It has formatting the editor cannot keep. Change both fields so they match.")}</AdminState>
            <label className="admin-search-label admin-form-wide"><span>HTML</span><textarea className="admin-search" rows={8} required value={editor.form.ContentHtml} onChange={(event) => change({ ContentHtml: event.target.value })} /></label>
            <label className="admin-search-label admin-form-wide"><span>JSON</span><textarea className="admin-search" rows={8} required value={editor.form.ContentJson} onChange={(event) => change({ ContentJson: event.target.value })} /></label></>}
        {editor.blog && <label className="admin-search-label admin-form-wide"><span>{x("Lý do sửa (không bắt buộc)", "Reason (optional)")}</span><input className="admin-search" maxLength={500} value={editor.form.Reason} onChange={(event) => change({ Reason: event.target.value })} /></label>}
      </div><label className="admin-subscription-toggle"><input type="checkbox" checked={editor.form.IsPublished} onChange={(event) => change({ IsPublished: event.target.checked })} />{x("Đăng lên ứng dụng ngay khi lưu", "Publish to the app on saving")}</label></fieldset>
      {(error || failed) && <AdminState tone="danger" title={x("Chưa lưu được", "Not saved")}>{error || failed}</AdminState>}
      <div className="admin-dialog-actions"><button type="button" className="admin-secondary-button" disabled={command.busy} onClick={() => setEditor(null)}>{x("Huỷ", "Cancel")}</button><button type="submit" className="admin-primary-button" disabled={command.busy || command.blocked}>{command.busy ? x("Đang lưu…", "Saving…") : x("Lưu bài viết", "Save post")}</button></div>
    </form></AdminModal>}
    {publishing && <AdminReasonDialog optional title={publishing.isPublished ? x("Đăng bài này?", "Publish this post?") : x("Gỡ bài này?", "Unpublish this post?")} busy={command.busy} error={failed} value={publishing.reason} onChange={(reason) => setPublishing((value) => ({ ...value, reason }))}
      confirmLabel={publishing.isPublished ? x("Đăng", "Publish") : x("Gỡ bài", "Unpublish")} onCancel={() => setPublishing(null)} onConfirm={() => void publish()}><strong>{publishing.blog.title}</strong>. {publishing.isPublished ? x("Người dùng sẽ thấy bài trong ứng dụng.", "People will see it in the app.") : x("Bài sẽ biến mất khỏi ứng dụng, đăng lại được bất cứ lúc nào.", "It leaves the app and can be published again any time.")}</AdminReasonDialog>}
    {removing && <AdminReasonDialog danger title={x("Xoá bài này?", "Delete this post?")} busy={command.busy} error={failed} value={removing.reason} onChange={(reason) => setRemoving((value) => ({ ...value, reason }))} confirmLabel={x("Xoá bài", "Delete post")} onCancel={() => setRemoving(null)} onConfirm={() => void remove()}><strong>{removing.blog.title}</strong>. {x("Bài sẽ biến mất khỏi ứng dụng và trang này.", "It leaves the app and this console.")}</AdminReasonDialog>}
  </div>;
}
