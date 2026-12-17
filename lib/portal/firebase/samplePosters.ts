/**
 * Sample event posters for demo mode: free Unsplash photos kept on the
 * house's Cloudinary account (folder `kaziranga-site/samples`, safe to delete
 * later), cut to a tall 4:5 poster. No lettering on them: the card under the
 * poster carries the event's name. Never imported outside demo data.
 */
const CLOUD = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || 'yqpfcafu';

export function samplePoster(photo: string): string {
  return `https://res.cloudinary.com/${CLOUD}/image/upload/c_fill,g_auto,w_1080,h_1350/f_auto,q_auto,w_720/kaziranga-site/samples/${photo}`;
}
