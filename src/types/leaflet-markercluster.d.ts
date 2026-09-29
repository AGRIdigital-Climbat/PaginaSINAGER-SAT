declare module 'leaflet.markercluster' {
  import * as L from 'leaflet'
  
  interface MarkerClusterGroupOptions {
    maxClusterRadius?: number
    disableClusteringAtZoom?: number
    showCoverageOnHover?: boolean
    spiderfyOnMaxZoom?: boolean
    removeOutsideVisibleBounds?: boolean
    animate?: boolean
    animateAddingMarkers?: boolean
  }

  interface MarkerCluster extends L.Marker {
    getChildCount(): number
    getAllChildMarkers(): L.Marker[]
    getBounds(): L.LatLngBounds
  }

  class MarkerClusterGroup extends L.LayerGroup {
    constructor(options?: MarkerClusterGroupOptions)
    addLayer(layer: L.Layer): this
    addLayers(layers: L.Layer[]): this
    removeLayer(layer: L.Layer): this
    removeLayers(layers: L.Layer[]): this
    clearLayers(): this
    getVisibleParent(marker: L.Marker): L.Marker | null
  }

  function markerClusterGroup(options?: MarkerClusterGroupOptions): MarkerClusterGroup

  namespace L {
    function markerClusterGroup(options?: MarkerClusterGroupOptions): MarkerClusterGroup
  }
}
