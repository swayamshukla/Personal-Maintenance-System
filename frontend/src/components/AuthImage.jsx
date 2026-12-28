import React, { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';
import { fetchProtectedBlob } from '../api/client';

/**
 * Securely renders user-isolated pictures.
 * Uses Cloudinary URL directly if available; otherwise fetches protected API blob with JWT header.
 */
const AuthImage = ({ picture, alt, className = '' }) => {
  const isExternal = picture?.storageProvider === 'cloudinary' && picture?.fileUrl;
  const [src, setSrc] = useState(isExternal ? picture.fileUrl : null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!picture?._id) return undefined;
    if (isExternal) {
      setSrc(picture.fileUrl);
      setError(false);
      return undefined;
    }

    let objectUrl = null;
    let cancelled = false;

    const load = async () => {
      try {
        const blob = await fetchProtectedBlob(`/pictures/${picture._id}/file`);
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setSrc(objectUrl);
        setError(false);
      } catch {
        if (!cancelled) setError(true);
      }
    };

    load();
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [picture?._id, picture?.fileUrl, isExternal]);

  if (error) {
    return (
      <div
        className={`flex items-center justify-center bg-slate-100 text-slate-400 dark:bg-slate-800 ${className}`}
      >
        <ImageOff className="h-6 w-6" />
      </div>
    );
  }

  if (!src) {
    return <div className={`animate-pulse bg-slate-200 dark:bg-slate-800 ${className}`} />;
  }

  return (
    <img
      src={src}
      alt={alt || picture?.title || 'Uploaded picture'}
      className={className}
      loading="lazy"
    />
  );
};

export default AuthImage;
