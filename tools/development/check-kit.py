#!/usr/bin/env python3
"""Read-only validation for the INNERWORLDS development intelligence overlay."""
from pathlib import Path
import re
import sys

root = Path(__file__).resolve().parents[2]
expected = {
    "innerworlds-product", "innerworlds-art-director",
    "innerworlds-generative-engineer", "innerworlds-ux-architect",
    "innerworlds-fidelity-evaluator", "innerworlds-privacy-security",
    "innerworlds-release-engineer",
}
docs = {
    "WORKFLOWS", "ROADMAP", "ARCHITECTURE", "DESIGN-SYSTEM",
    "ARTISTIC-INTELLIGENCE", "MODEL-REGISTRY", "EVALUATION-STANDARDS",
    "PRIVACY", "RESEARCH", "TEMPLATES",
}
errors = []
skills = root / ".agents" / "skills"
agents = root / "AGENTS.md"
required = [agents, *(skills / name / "SKILL.md" for name in sorted(expected)),
            *(root / "docs" / "development" / (name + ".md") for name in sorted(docs))]
for p in required:
    if not p.is_file():
        errors.append(f"Missing: {p.relative_to(root)}")
        continue
    body = p.read_text(encoding="utf-8")
    if p.name == "SKILL.md":
        parts = body.split("---", 2)
        if len(parts) != 3 or parts[0].strip():
            errors.append(f"Invalid frontmatter: {p.relative_to(root)}")
        else:
            fields = dict(re.findall(r"^(name|description):\s*(\S.*?)\s*$", parts[1], re.M))
            if fields.get("name") != p.parent.name:
                errors.append(f"Skill name mismatch: {p.relative_to(root)}")
            if not fields.get("description"):
                errors.append(f"Empty description: {p.relative_to(root)}")
            if not parts[2].strip():
                errors.append(f"Empty skill body: {p.relative_to(root)}")
        if agents.exists() and str(p.relative_to(root)) not in agents.read_text():
            errors.append(f"Not routed by AGENTS.md: {p.parent.name}")
    for link in re.findall(r"\]\(([^)]+)\)", body):
        if re.match(r"^[a-zA-Z][a-zA-Z0-9+.-]*:", link) or link.startswith("#"):
            continue
        target = (p.parent / link.split("#", 1)[0]).resolve()
        if not target.is_relative_to(root) or not target.exists():
            errors.append(f"Broken or outside link: {p.relative_to(root)} -> {link}")
    if re.search(r"(?i)\bTODO\b|\[insert here\]|\[fill in\]", body):
        errors.append(f"Unfinished scaffold: {p.relative_to(root)}")

if errors:
    print("\n".join(errors), file=sys.stderr)
    sys.exit(1)
print(f"PASS: {len(expected)} routed skills, {len(docs)} shared documents, AGENTS.md, internal links and skill metadata.")
