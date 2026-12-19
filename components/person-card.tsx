"use client";

import { CldImage } from "next-cloudinary";

import { PORTRAIT_ASPECT_RATIO, type PersonEntry } from "@/lib/person";
import { isSafeHref } from "@/lib/rich-text-constants";

// next-cloudinary's components use hooks internally but don't ship their
// own "use client" boundary, so they break when rendered straight from a
// Server Component — this wrapper is the client boundary instead.
export function PersonCard({ person }: { person: PersonEntry }) {
  // Empty or unsafe URLs (half-filled rows in the editor) are skipped.
  const links = person.socialLinks.filter((link) => isSafeHref(link.url));

  return (
    <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:gap-10">
      <div
        className="relative w-32 shrink-0 overflow-hidden border border-white/15 bg-white/5"
        style={{ aspectRatio: PORTRAIT_ASPECT_RATIO }}
      >
        {person.image && (
          <CldImage
            src={person.image.cloudinaryPublicId}
            alt={person.name}
            fill
            crop={
              person.image.crop
                ? { type: "crop", ...person.image.crop }
                : undefined
            }
            sizes="128px"
            className="object-cover"
          />
        )}
      </div>
      <div>
        <h2 className="font-serif text-xl tracking-wide">{person.name}</h2>
        {person.role && (
          <p className="mt-1 font-serif text-sm text-white/50">{person.role}</p>
        )}
        {person.bio && (
          <p className="mt-4 max-w-2xl font-serif text-base leading-relaxed whitespace-pre-line text-white/80">
            {person.bio}
          </p>
        )}
        {links.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
            {links.map((link, index) => (
              <li key={index}>
                <a
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-serif text-sm text-white/70 underline underline-offset-2 hover:text-white"
                >
                  {link.label || link.url}
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

