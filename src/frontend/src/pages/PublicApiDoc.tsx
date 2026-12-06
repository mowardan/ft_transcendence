import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import LanguageSwitcher from "../components/LanguageSwitcher";

const CODE_BLOCK_CLASS =
  "bg-bg border border-border rounded-md p-4 overflow-x-auto my-3 text-xs font-mono text-text leading-relaxed";

const PublicApiDoc: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const endpoints = [
    { methodPath: "GET /api/v1/files", desc: t("apiDoc.endpointListDesc") },
    { methodPath: "GET /api/v1/files/:id", desc: t("apiDoc.endpointGetDesc") },
    { methodPath: "POST /api/v1/files", desc: t("apiDoc.endpointUploadDesc") },
    { methodPath: "PUT /api/v1/files/:id", desc: t("apiDoc.endpointRenameDesc") },
    { methodPath: "DELETE /api/v1/files/:id", desc: t("apiDoc.endpointDeleteDesc") },
  ];

  const statusCodes = [
    { code: "200", meaning: t("apiDoc.status200") },
    { code: "201", meaning: t("apiDoc.status201") },
    { code: "204", meaning: t("apiDoc.status204") },
    { code: "400", meaning: t("apiDoc.status400") },
    { code: "401", meaning: t("apiDoc.status401") },
    { code: "404", meaning: t("apiDoc.status404") },
    { code: "409", meaning: t("apiDoc.status409") },
    { code: "413", meaning: t("apiDoc.status413") },
    { code: "415", meaning: t("apiDoc.status415") },
    { code: "429", meaning: t("apiDoc.status429") },
  ];

  return (
    <div className="min-h-screen bg-bg">
      <header className="flex items-center justify-between px-6 py-4 border-b border-border bg-surface max-sm:flex-col max-sm:gap-3">
        <div>
          <Link to="/dashboard" className="text-xl font-bold tracking-[-0.02em] text-text no-underline">
            <span>{t("app.name")}</span>
          </Link>
        </div>

        <div className="flex items-center gap-3">
          <LanguageSwitcher compact />
        </div>
      </header>

      <main className="max-w-[780px] mx-auto px-4 py-8">
        <div className="bg-surface border border-border rounded-lg shadow-sm p-[clamp(1.5rem,4vw,2.5rem)]">
          <header className="mb-8">
            <div className="inline-block bg-bg border border-border rounded-full px-2.5 py-1 text-xs font-medium text-text-muted mb-3">
              <span>{t("apiDoc.badge")}</span>
            </div>
            <h1 className="m-0 text-2xl font-bold text-text">{t("apiDoc.title")}</h1>
            <p className="mt-1.5 text-sm text-text-muted">{t("apiDoc.subtitle")}</p>
            <div className="mt-2 text-xs text-text-muted">
              <span>{t("apiDoc.basePathLabel")}</span>
            </div>
          </header>

          {/* Section 1: API Keys */}
          <section className="mb-8">
            <h2 className="text-lg font-semibold text-text mb-2 pb-2 border-b border-border">
              {t("apiDoc.section1Title")}
            </h2>
            <p className="text-sm text-text-muted leading-relaxed mb-4">
              {t("apiDoc.section1Text")}
            </p>

            <div className="mb-5">
              <h3 className="text-base font-semibold text-text mb-1.5">
                {t("apiDoc.generateKeyTitle")}
              </h3>
              <pre dir="ltr" className={CODE_BLOCK_CLASS}>
                {`POST /api/auth/api-key/generate
Content-Type: application/json
Cookie: token=<login-token>

{
  "name": "My file API key"
}`}
              </pre>
              <p className="text-sm text-text-muted leading-relaxed">
                {t("apiDoc.generateKeyDesc")}
              </p>
              <pre dir="ltr" className={CODE_BLOCK_CLASS}>
                {`{
  "randomKey": "<show-this-to-the-user-once>",
  "apiId": 12
}`}
              </pre>
              <p className="text-sm text-text-muted leading-relaxed">
                {t("apiDoc.generateKeyNote")}
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-text mb-1.5">
                {t("apiDoc.revokeKeyTitle")}
              </h3>
              <pre dir="ltr" className={CODE_BLOCK_CLASS}>
                {`DELETE /api/auth/api-key/revoke/12
Cookie: token=<login-token>`}
              </pre>
              <p className="text-sm text-text-muted leading-relaxed mb-2">
                {t("apiDoc.revokeKeyDesc")}
              </p>
              <p className="text-sm text-text-muted leading-relaxed">
                {t("apiDoc.revokeKeyNote")}
              </p>
            </div>
          </section>

          {/* Section 2: Public File API */}
          <section className="mb-8">
            <h2 className="text-lg font-semibold text-text mb-2 pb-2 border-b border-border">
              {t("apiDoc.section2Title")}
            </h2>
            <p className="text-sm text-text-muted leading-relaxed">
              {t("apiDoc.section2Text")}
            </p>
            <pre dir="ltr" className={CODE_BLOCK_CLASS}>
              {`X-API-Key: <your-api-key>`}
            </pre>

            <div className="overflow-x-auto mb-6">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr>
                    <th className="text-start font-semibold p-2.5 border border-border bg-bg text-text">
                      {t("apiDoc.tableColMethodPath")}
                    </th>
                    <th className="text-start font-semibold p-2.5 border border-border bg-bg text-text">
                      {t("apiDoc.tableColDescription")}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {endpoints.map((ep) => (
                    <tr key={ep.methodPath}>
                      <td dir="ltr" className="p-2.5 border border-border text-text font-mono text-xs whitespace-nowrap">
                        {ep.methodPath}
                      </td>
                      <td className="p-2.5 border border-border text-text-muted">
                        {ep.desc}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* 2.1 List Files */}
            <div className="mb-6">
              <h3 className="text-base font-semibold text-text mb-1.5">
                {t("apiDoc.listFilesTitle")}
              </h3>
              <pre dir="ltr" className={CODE_BLOCK_CLASS}>
                {`GET /api/v1/files
X-API-Key: <your-api-key>`}
              </pre>
              <p className="text-sm text-text-muted leading-relaxed">
                {t("apiDoc.listFilesDesc")}
              </p>
              <pre dir="ltr" className={CODE_BLOCK_CLASS}>
                {`{
  "message": "Files retrieved successfully.",
  "files": [
    {
      "id": 12,
      "filename": "image.png",
      "mime_type": "image/png",
      "size_bytes": 120,
      "createdAt": "2026-10-29T12:00:00.000Z"
    }
  ],
  "total_items": 1
}`}
              </pre>
              <p className="text-sm text-text-muted leading-relaxed">
                {t("apiDoc.listFilesNote")}
              </p>
            </div>

            {/* 2.2 Get One File */}
            <div className="mb-6">
              <h3 className="text-base font-semibold text-text mb-1.5">
                {t("apiDoc.getFileTitle")}
              </h3>
              <pre dir="ltr" className={CODE_BLOCK_CLASS}>
                {`GET /api/v1/files/12
X-API-Key: <your-api-key>`}
              </pre>
              <p className="text-sm text-text-muted leading-relaxed">
                {t("apiDoc.getFileDesc")}
              </p>
              <pre dir="ltr" className={CODE_BLOCK_CLASS}>
                {`{
  "files": {
    "id": 12,
    "filename": "image.png",
    "mime_type": "image/png",
    "size_bytes": 120,
    "created_at": "2026-10-29T12:00:00.000Z"
  }
}`}
              </pre>
              <p className="text-sm text-text-muted leading-relaxed">
                {t("apiDoc.getFileNote")}
              </p>
            </div>

            {/* 2.3 Upload a File */}
            <div className="mb-6">
              <h3 className="text-base font-semibold text-text mb-1.5">
                {t("apiDoc.uploadFileTitle")}
              </h3>
              <p className="text-sm text-text-muted leading-relaxed">
                {t("apiDoc.uploadFileDesc")}
              </p>
              <pre dir="ltr" className={CODE_BLOCK_CLASS}>
                {`curl -X POST 'https://<host>/api/v1/files' \\
  -H 'X-API-Key: <your-api-key>' \\
  -F 'file=@image.png;type=image/png'`}
              </pre>
              <p className="text-sm text-text-muted leading-relaxed mb-2">
                {t("apiDoc.uploadFileLimits")}
              </p>
              <p className="text-sm text-text-muted leading-relaxed">
                {t("apiDoc.uploadFileSuccess")}
              </p>
              <pre dir="ltr" className={CODE_BLOCK_CLASS}>
                {`{
  "file": {
    "id": 12,
    "filename": "image.png",
    "mime_type": "image/png",
    "size_bytes": 120
  }
}`}
              </pre>
              <p className="text-sm text-text-muted leading-relaxed">
                {t("apiDoc.uploadFileNote")}
              </p>
            </div>

            {/* 2.4 Rename a File */}
            <div className="mb-6">
              <h3 className="text-base font-semibold text-text mb-1.5">
                {t("apiDoc.renameFileTitle")}
              </h3>
              <p className="text-sm text-text-muted leading-relaxed">
                {t("apiDoc.renameFileDesc")}
              </p>
              <pre dir="ltr" className={CODE_BLOCK_CLASS}>
                {`curl -X PUT 'https://<host>/api/v1/files/12' \\
  -H 'X-API-Key: <your-api-key>' \\
  -H 'Content-Type: application/json' \\
  -d '{"filename":"project-image.png"}'`}
              </pre>
              <p className="text-sm text-text-muted leading-relaxed">
                {t("apiDoc.renameFileRules")}
              </p>
              <pre dir="ltr" className={CODE_BLOCK_CLASS}>
                {`{
  "msg": "file changed successfully"
}`}
              </pre>
            </div>

            {/* 2.5 Delete a File */}
            <div>
              <h3 className="text-base font-semibold text-text mb-1.5">
                {t("apiDoc.deleteFileTitle")}
              </h3>
              <p className="text-sm text-text-muted leading-relaxed">
                {t("apiDoc.deleteFileDesc")}
              </p>
              <pre dir="ltr" className={CODE_BLOCK_CLASS}>
                {`DELETE /api/v1/files/12
X-API-Key: <your-api-key>`}
              </pre>
              <p className="text-sm text-text-muted leading-relaxed">
                {t("apiDoc.deleteFileNote")}
              </p>
            </div>
          </section>

          {/* Section 3: Errors & Rate Limiting */}
          <section className="mb-8">
            <h2 className="text-lg font-semibold text-text mb-3 pb-2 border-b border-border">
              {t("apiDoc.section3Title")}
            </h2>
            <div className="overflow-x-auto mb-4">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr>
                    <th className="text-start font-semibold p-2.5 border border-border bg-bg text-text">
                      {t("apiDoc.tableColStatus")}
                    </th>
                    <th className="text-start font-semibold p-2.5 border border-border bg-bg text-text">
                      {t("apiDoc.tableColMeaning")}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {statusCodes.map((row) => (
                    <tr key={row.code}>
                      <td dir="ltr" className="p-2.5 border border-border text-text font-mono text-xs whitespace-nowrap">
                        {row.code}
                      </td>
                      <td className="p-2.5 border border-border text-text-muted">
                        {row.meaning}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-sm text-text-muted leading-relaxed">
              {t("apiDoc.rateLimitNote")}
            </p>
          </section>

          <footer className="flex items-center justify-between gap-4 pt-6 border-t border-border flex-wrap">
            <Link
              to="/settings"
              className="inline-flex items-center justify-center bg-button-bg text-button-text border border-button-bg rounded-sm py-2.5 px-4 text-sm font-semibold no-underline transition-colors duration-150 hover:bg-button-hover hover:border-button-hover"
            >
              {t("apiDoc.manageApiKeys")}
            </Link>
          </footer>
        </div>
      </main>
    </div>
  );
};

export default PublicApiDoc;
