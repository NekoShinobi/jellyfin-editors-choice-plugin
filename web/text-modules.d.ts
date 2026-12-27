// web/build.mjs loads .css and .html imports as strings.
declare module "*.css" {
    const text: string;
    export default text;
}

declare module "*.html" {
    const text: string;
    export default text;
}
