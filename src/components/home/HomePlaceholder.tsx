import { Link } from "react-router-dom";

type HomePlaceholderProps = {
  title: string;
  description: string;
  planLink?: boolean;
};

export function HomePlaceholder({ title, description, planLink = false }: HomePlaceholderProps) {
  return (
    <section className="iadm-card">
      <div className="iadm-card-body">
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="mt-2 text-sm text-gray-600">{description}</p>
        {planLink && (
          <Link className="mt-4 inline-flex text-sm font-medium text-[#8B3DFF] hover:underline" to="/app/services/argus_chat?view=plan">
            Open Strategic Business Plan
          </Link>
        )}
      </div>
    </section>
  );
}
