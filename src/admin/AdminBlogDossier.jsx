import { useEffect, useRef, useState } from "react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { getAdminBlogContentApi, getAdminBlogDetailApi } from "../services/admin";
import { adminQueryKey } from "./adminQueryClient";
import { RefreshCw, X } from "lucide-react";
import { AdminListState, AdminPanel, AdminStatusBadge } from "./AdminPrimitives";
import { AdminState } from "./AdminState";
import { useAdminLocale } from "./AdminLocaleContext";
import { adminBlogPreviewDocument } from "./adminBlogContent";

export default function AdminBlogDossier({ actorId, blogId, enabled, onClose }) {
  const { t } = useAdminLocale();
  const heading = useRef(null);
  const [field, setField] = useState("preview");
  const [tokens, setTokens] = useState({});
  const detail = useQuery({ queryKey: adminQueryKey(actorId, "blog-detail", { blogId }),
    queryFn: ({ signal }) => getAdminBlogDetailApi(blogId, { signal }), enabled: Boolean(enabled && blogId), retry: false });
  const blog = detail.isSuccess ? detail.data?.blog : null;
  const content = useInfiniteQuery({ queryKey: adminQueryKey(actorId, "blog-content", { blogId, version: blog?.version, field }),
    queryFn: ({ pageParam, signal }) => getAdminBlogContentApi(blogId, { Field: field, Offset: pageParam, Limit: 4000, ExpectedVersion: blog.version }, { signal }),
    enabled: Boolean(enabled && blog && field !== "preview"), initialPageParam: 0, getNextPageParam: (last) => last.nextOffset ?? undefined,
    refetchOnWindowFocus: false, refetchOnReconnect: false, retry: false });
  const reload = async () => {
    const result = await detail.refetch();
    if (!result.isError && result.data?.blog?.version === blog?.version && field !== "preview") void content.refetch();
  };
  useEffect(() => {
    const previous = document.activeElement; heading.current?.focus(); heading.current?.scrollIntoView({ block: "nearest" });
    return () => { if (previous instanceof HTMLElement && previous.isConnected) previous.focus(); };
  }, []);
  useEffect(() => {
    const update = () => {
      const style = getComputedStyle(document.documentElement);
      setTokens(Object.fromEntries(["surface", "text", "font-sans", "text-body", "space-3"].map((key) => [key, style.getPropertyValue(`--admin-${key}`)])));
    };
    update(); const observer = new MutationObserver(update); observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-admin-theme"] });
    return () => observer.disconnect();
  }, []);
  return <section aria-label={t("blog.dossier")} ref={heading} tabIndex={-1} style={{ outline: "none", scrollMarginTop: "5rem" }}>
    <AdminPanel title={blog?.title || t("blog.dossier")} meta={blog?.category?.name} actions={<>
      {blog && <AdminStatusBadge tone={blog.isPublished ? "success" : "neutral"}>{t(blog.isPublished ? "blog.published" : "blog.private")}</AdminStatusBadge>}
      <button type="button" className="admin-icon-button" onClick={() => void reload()} disabled={detail.isFetching} aria-label={t("blog.reload")} title={t("blog.reload")}><RefreshCw size={16} /></button>
      <button type="button" className="admin-icon-button" onClick={onClose} aria-label={t("blog.close")} title={t("blog.close")}><X size={16} /></button></>}>
      <AdminListState query={detail} />
      {blog && <>
        <div className="admin-tabs" role="tablist" aria-label={t("blog.dossier")}>{["preview", "html", "json"].map((value) => <button key={value} type="button" role="tab" aria-selected={field === value} onClick={() => setField(value)}>{t(`blog.${value}`)}</button>)}</div>
        {field === "preview" && (detail.data.previewHtml == null ? <AdminState title={t("blog.review")} tone="warning" />
          : <iframe className="admin-blog-preview" title={t("blog.preview")} sandbox="" referrerPolicy="no-referrer" srcDoc={adminBlogPreviewDocument(detail.data.previewHtml, tokens)} />)}
        {field === "preview" && <p className="admin-editor-help">{t("blog.previewHelp")}</p>}
        {field !== "preview" && <>
          <AdminListState query={content} />
          {content.isSuccess && <><pre className="admin-report-content">{content.data.pages.map((page) => page.content).join("")}</pre>{content.hasNextPage && <button type="button" className="admin-secondary-button" disabled={content.isFetchingNextPage} onClick={() => void content.fetchNextPage()}>{t(content.isFetchingNextPage ? "common.loading" : "blog.loadMore")}</button>}</>}
        </>}
      </>}
    </AdminPanel>
  </section>;
}
