import sanityClient from "@sanity/client";
import imageUrlBuilder  from "@sanity/image-url";


export const client = sanityClient({
    projectId: import.meta.env.VITE_PROJECT_ID,
    dataset: 'production',
    apiVersion: '2022-02-01',
    useCdn: true
});

const builder = imageUrlBuilder(client);

// Defaults for every image: auto=format serves WebP/AVIF to browsers that
// accept them; fit=max never upscales past the original or crops. Call sites
// still chain `.width()` etc. to size the image for where it's displayed.
export const urlFor = (source) => (source ? builder.image(source).auto('format').fit('max') : null);
