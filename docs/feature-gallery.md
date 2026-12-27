# Feature gallery

The gallery uses the `features` group in Payload: heading, accent and
1 to 12 feature items (icon, title, description, image, video, alt). The section
description and the dialog labels are no longer shown.

`FeatureGallery.astro` shows a list of features beside one Lomi window. The item's
`icon` (**Preview scene** in the CMS: `terminal`, `panels`, `code`, `expand`,
`git`, `spark`) chooses which [recording of the app](hero-scene.md) plays there.
The window is decorative and hidden from assistive technology. A narrow stage
shows its left part. The list uses the app's own icons.

On screens tall enough, and with up to six features, the section pins and page
scroll moves through them; choosing one in the list scrolls to it. Otherwise choosing one switches
in place. Below 900px the list is a row of icons with the chosen feature's text
under it.

An image or video uploaded in the CMS replaces the window for that step. With both, the image is the video poster. Feature
alt text overrides the media description, falling back to it or the title.

Without JavaScript the stage and description stay on the first feature. Reduced
motion shows each step's finished window.

See [the editing guide](cms-editing.md). The older videos in
`src/assets/product/demos/` ([composition](../media/feature-demos/README.md)) show a
previous version of the app and are no longer used.
