declare module '@svg-maps/india' {
  export interface SvgMapLocation {
    name: string;
    id: string;
    path: string;
  }
  export interface SvgMapData {
    label: string;
    viewBox: string;
    locations: SvgMapLocation[];
  }
  const india: SvgMapData;
  export default india;
}
