import { Button } from "@polyutils/components";
import { useState } from "react";
import { AppRoutes } from "../../lib/common/AppRoutes";
import { parseMarkdown } from "../../lib/common/parseMarkdown";
import SoftwareCard from "../../lib/common/ui/SoftwareCard";

type SoftwareProject = {
  id: string;
  title: string;
  summary: string;
  labels: string[];
  repositoryUrl: string;
  readmeRawUrl: string;
  readmeSourceUrl: string;
  readmeBaseUrl: string;
  readmeFormat: "markdown" | "rst";
  links: Array<{ label: string; href: string }>;
};

const projects: SoftwareProject[] = [
  {
    id: "konen",
    title: "Konen",
    summary: "Human-centered orchestration of AI agents",
    labels: ["Python 3.13-3.15", "Open source", "MIT"],
    repositoryUrl: "https://github.com/polyshape/konen",
    readmeRawUrl:
      "https://raw.githubusercontent.com/polyshape/konen/main/README.md",
    readmeSourceUrl:
      "https://github.com/polyshape/konen/blob/main/README.md",
    readmeBaseUrl: "https://github.com/polyshape/konen/blob/main/",
    readmeFormat: "markdown",
    links: [
      { label: "View repository", href: "https://github.com/polyshape/konen" },
      {
        label: "Read documentation",
        href: "https://polyshape.github.io/konen/",
      },
    ],
  },
  {
    id: "topodbx",
    title: "TopoDBX",
    summary:
      "Persistence and querying for TopoNetX combinatorial complexes across database engines",
    labels: ["Python 3.11+", "TopoNetX", "MIT"],
    repositoryUrl: "https://github.com/polyshape/TopoDBX",
    readmeRawUrl:
      "https://raw.githubusercontent.com/polyshape/TopoDBX/main/README.rst",
    readmeSourceUrl:
      "https://github.com/polyshape/TopoDBX/blob/main/README.rst",
    readmeBaseUrl: "https://github.com/polyshape/TopoDBX/blob/main/",
    readmeFormat: "rst",
    links: [
      { label: "View repository", href: "https://github.com/polyshape/TopoDBX" },
      {
        label: "Read user guide",
        href: "https://polyshape.github.io/TopoDBX/",
      },
    ],
  },
];

const readmeRequests = new Map<string, Promise<string>>();

function fetchReadme(project: SoftwareProject) {
  const existingRequest = readmeRequests.get(project.id);
  if (existingRequest) return existingRequest;

  const request = fetch(project.readmeRawUrl)
    .then((response) => {
      if (!response.ok) {
        throw new Error(`GitHub returned ${response.status}`);
      }
      return response.text();
    })
    .catch((error) => {
      readmeRequests.delete(project.id);
      throw error;
    });

  readmeRequests.set(project.id, request);
  return request;
}

function SoftwareProjectCard({ project }: { project: SoftwareProject }) {
  const [readme, setReadme] = useState("");
  const [readmeState, setReadmeState] = useState<
    "idle" | "loading" | "loaded" | "error"
  >("idle");

  const loadReadme = async () => {
    if (readmeState === "loading" || readmeState === "loaded") return;
    setReadmeState("loading");
    try {
      setReadme(await fetchReadme(project));
      setReadmeState("loaded");
    } catch {
      setReadmeState("error");
    }
  };

  return (
    <SoftwareCard
      title={project.title}
      content={project.summary}
      labels={project.labels}
      onOpen={() => {
        void loadReadme();
      }}
      details={
        <section
          className="software-readme"
          aria-labelledby={`${project.id}-readme-title`}
        >
          <div className="software-readme__body">
            {readmeState === "idle" || readmeState === "loading" ? (
              <p className="software-readme__status" role="status">
                Loading README from GitHub...
              </p>
            ) : readmeState === "error" ? (
              <div className="software-readme__status" role="alert">
                <p>Could not load the README from GitHub.</p>
                <Button
                  appearance="outline"
                  size="small"
                  onClick={() => {
                    void loadReadme();
                  }}
                >
                  Try again
                </Button>{" "}
                <a href={project.readmeSourceUrl} target="_blank" rel="noreferrer">
                  Open on GitHub
                </a>
              </div>
            ) : (
              <div className="software-readme__markdown">
                {parseMarkdown(readme, {
                  baseUrl: project.readmeBaseUrl,
                  format: project.readmeFormat,
                  fullDocument: true,
                })}
              </div>
            )}
          </div>
        </section>
      }
      links={project.links}
    />
  );
}

export default function Software() {
  return (
    <div className="prose prose--big software-page">
      <h1 className="hero__title">{AppRoutes.SOFTWARE.title}</h1>
      <div className="software-card__list">
        {projects.map((project) => (
          <SoftwareProjectCard project={project} key={project.id} />
        ))}
      </div>
    </div>
  );
}
