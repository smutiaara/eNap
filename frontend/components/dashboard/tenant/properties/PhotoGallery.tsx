"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import styles from "../../../../app/tenant/properties/properties.module.css";
import { apiFetch } from "../../../../lib/api";

type Props = { path: string; title: string; images: string[]; chooseCover?: boolean };
const maxPhotos = 12;
const maxBytes = 3 * 1024 * 1024;
const fileTypes = ["image/jpeg", "image/png", "image/webp"];

function readFiles(form: HTMLFormElement, count: number) {
  const files = new FormData(form).getAll("photos").filter((entry): entry is File => entry instanceof File && entry.size > 0);
  if (!files.length) throw new Error("Choose at least one photo.");
  if (files.length > maxPhotos - count) throw new Error("Choose fewer photos. Each gallery holds up to 12.");
  if (files.some((file) => file.size > maxBytes || !fileTypes.includes(file.type))) {
    throw new Error("Choose JPG, PNG or WebP photos up to 3 MB each.");
  }
  return files;
}

async function uploadPhoto(path: string, file: File) {
  const body = new FormData();
  body.set("photo", file);
  return apiFetch<{ images: string[] }>(path, { method: "POST", body });
}

function GalleryItems({ images, pickingCover, removing, cover, pending, onCover, onRemove }: {
  images: string[]; pickingCover: boolean; cover?: string; pending: boolean; onCover: (photo: string) => void;
  removing: boolean; onRemove: (photo: string) => void;
}) {
  return (
    <ul className={styles.photoGrid}>
      {images.map((photo, index) => (
        <li key={`${photo}-${index}`}>
          <div className={styles.cover}>
            <Image src={photo} alt={`Photo ${index + 1}`} fill unoptimized sizes="(max-width: 36rem) 45vw, 180px" />
            {photo === cover && <span className={styles.photoLabel}>Cover photo</span>}
            {pickingCover && photo !== cover && <button className={styles.photoAction} type="button" disabled={pending}
              aria-label={`Set photo ${index + 1} as cover`} onClick={() => onCover(photo)}>Set as cover</button>}
            {removing && <button className={styles.photoRemove} type="button" disabled={pending}
              aria-label={`Remove photo ${index + 1}`} onClick={() => onRemove(photo)}>Remove</button>}
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function PhotoGallery({ path, title, images, chooseCover = false }: Props) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [progress, setProgress] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [mode, setMode] = useState<"cover" | "remove" | null>(null);

  function start() {
    setPending(true);
    setMessage("");
    setError("");
  }

  async function addPhotos(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    let completed = 0;
    start();
    try {
      const files = readFiles(form, images.length);
      for (const file of files) {
        setProgress(`Uploading photo ${completed + 1} of ${files.length}…`);
        await uploadPhoto(path, file);
        completed++;
      }
      setMessage(completed === 1 ? "Photo added." : `${completed} photos added.`);
    } catch (cause) {
      const detail = cause instanceof Error ? cause.message : "Could not upload photos.";
      setError(completed ? `${completed} saved. ${detail} Select the remaining photos to retry.` : detail);
    } finally {
      if (completed) { form.reset(); router.refresh(); }
      setProgress("");
      setPending(false);
    }
  }

  async function changePhoto(photo: string, remove: boolean) {
    if (pending) return;
    if (remove && !window.confirm("Remove this photo from the gallery?")) return;
    start();
    try {
      await apiFetch(remove ? path : `${path}/cover`, {
        method: remove ? "DELETE" : "PATCH", body: JSON.stringify({ photo }),
      });
      setMode(null);
      setMessage(remove ? "Photo removed." : "Cover photo updated.");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update the gallery.");
    } finally { setPending(false); }
  }

  const visibleImages = images.filter((url) => /^https:\/\/[^\s/]+\//.test(url) || /^\/(?![/\\])/.test(url));
  return (
    <form className={styles.form} onSubmit={addPhotos}>
      <fieldset className={styles.panel} disabled={pending}>
        <legend>{title}</legend>
        {visibleImages.length > 0 && <div className={styles.photoTools}>
          {mode ? <button className={styles.manage} type="button" onClick={() => setMode(null)}>Cancel</button> : <>
            {chooseCover && visibleImages.length > 1 && <button className={styles.manage} type="button"
              onClick={() => setMode("cover")}>Change cover</button>}
            <button className={styles.manage} type="button" onClick={() => setMode("remove")}>Remove photo</button>
          </>}
        </div>}
        {visibleImages.length ? <GalleryItems images={visibleImages} pickingCover={mode === "cover"} removing={mode === "remove"}
          cover={chooseCover ? images[0] : undefined} pending={pending}
          onCover={(photo) => void changePhoto(photo, false)} onRemove={(photo) => void changePhoto(photo, true)} /> : <p>No photos yet.</p>}
        {images.length < maxPhotos && <>
          <label>Add photos <input type="file" name="photos" multiple accept={fileTypes.join(",")} required /></label>
          <p className={styles.hint}>JPG, PNG or WebP up to 3 MB each. {images.length} of {maxPhotos} photos.</p>
          <div className={styles.actions}><button className={styles.button} type="submit">Upload photos</button></div>
        </>}
        {(progress || message) && <p role="status">{progress || message}</p>}
        {error && <p className={styles.error} role="alert">{error}</p>}
      </fieldset>
    </form>
  );
}
