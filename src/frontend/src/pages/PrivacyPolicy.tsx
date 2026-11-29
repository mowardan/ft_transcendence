import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Link } from "react-router-dom";
import documentation from "../../docs/privacy-policy.md?raw";

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-bg text-text py-8 px-4">
      <div className="max-w-4xl mx-auto bg-surface border border-border rounded-lg p-6 sm:p-8 shadow-sm">
        <div className="mb-6">
          <Link
            to="/register"
            className="text-sm font-medium text-text-muted hover:text-text transition-colors"
          >
            ← Back to register
          </Link>
        </div>

        <article className="text-sm sm:text-base leading-relaxed text-text [&_h1]:text-2xl [&_h1]:font-bold [&_h1]:mb-4 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:mt-8 [&_h2]:mb-3 [&_h2]:pb-2 [&_h2]:border-b [&_h2]:border-border [&_h3]:text-base [&_h3]:font-semibold [&_h3]:mt-6 [&_h3]:mb-2 [&_p]:mb-3 [&_p]:text-text-muted [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-3 [&_li]:mb-1 [&_li]:text-text-muted [&_pre]:bg-bg [&_pre]:border [&_pre]:border-border [&_pre]:rounded-md [&_pre]:p-4 [&_pre]:overflow-x-auto [&_pre]:mb-4 [&_pre]:text-xs [&_code]:font-mono [&_code]:bg-bg [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded-sm [&_code]:text-text [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_table]:w-full [&_table]:border-collapse [&_table]:mb-4 [&_table]:text-sm [&_th]:text-left [&_th]:font-semibold [&_th]:p-2.5 [&_th]:border [&_th]:border-border [&_th]:bg-bg [&_td]:p-2.5 [&_td]:border [&_td]:border-border [&_td]:text-text-muted">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {documentation}
          </ReactMarkdown>
        </article>
       <div className="flex justify-end w-full">
          <Link
            to="/terms"
            className="text-sm text-text-muted hover:text-text transition-colors duration-150 no-underline"
          >
            Go to Terms and Conditions →
          </Link>
        </div>
      </div>
    </div>
  );
}