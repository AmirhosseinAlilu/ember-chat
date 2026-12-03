import React, { useEffect, useState } from 'react';
import { apiDownloadBlob } from '../lib/api';
import { sanitizeMediaUrl } from '../utils/chatUtils';

interface AuthenticatedImageProps {
  src?: string | null;
  alt: string;
  className?: string;
}

/**
 * Safely renders images either from sanitized public/data URIs or authenticated `/api/attachments/{id}/download` streams.
 */
export const AuthenticatedImage: React.FC<AuthenticatedImageProps> = ({
  src,
  alt,
  className,
}) => {
  const [resolvedSrc, setResolvedSrc] = useState<string>('');

  useEffect(() => {
    const cleanUrl = sanitizeMediaUrl(src);
    if (!cleanUrl) {
      setResolvedSrc('');
      return undefined;
    }

    if (!cleanUrl.startsWith('/api/attachments/')) {
      setResolvedSrc(cleanUrl);
      return undefined;
    }

    let revoked = false;
    let objectUrl: string | null = null;

    apiDownloadBlob(cleanUrl)
      .then((blob) => {
        if (revoked) return;
        objectUrl = URL.createObjectURL(blob);
        setResolvedSrc(objectUrl);
      })
      .catch(() => {
        if (!revoked) {
          setResolvedSrc('');
        }
      });

    return () => {
      revoked = true;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [src]);

  if (!resolvedSrc) {
    return null;
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      className={className}
    />
  );
};
