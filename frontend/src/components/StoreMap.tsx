import { useEffect, useRef, useState } from "react";
import { LngLatBounds, Map as LibreMap, Marker, setWorkerUrl, type GeoJSONSource } from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import "maplibre-gl/dist/maplibre-gl.css";
import { pick, type Lang } from "../i18n";
import type { Coordinates } from "../utils/storeLocator";
import LocatorIcon, { storeIconPath } from "./LocatorIcon";

setWorkerUrl(workerUrl);

export type MapStore = { id: string; name: string; position: Coordinates; approximate: boolean };
type Props = {
  lang: Lang;
  stores: MapStore[];
  selected?: string;
  locate?: () => void;
  userPosition?: Coordinates | null;
  onSelect?: (id: string) => void;
  onPick?: (position: Coordinates) => void;
};

const sourceId = "voic-stores";
const germany: Coordinates = [12.2, 51.65];
const duration = () => matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 540;

function fitStores(map: LibreMap, stores: MapStore[], animate = false) {
  if (!stores.length) {
    map.easeTo({ center: germany, zoom: 6.5, duration: animate ? duration() : 0 });
    return;
  }
  const bounds = new LngLatBounds();
  for (const store of stores) bounds.extend(store.position);
  const canvas = map.getContainer();
  const desktop = canvas.clientWidth > 680;
  map.fitBounds(bounds, {
    padding: { top: desktop ? 124 : 65, bottom: 50, left: desktop ? 55 : 87, right: desktop ? 55 : 87 },
    maxZoom: stores.length === 1 ? 13.8 : 13.2,
    duration: animate ? duration() : 0,
  });
}

function focusStore(map: LibreMap, store: MapStore) {
  map.easeTo({
    center: store.position,
    zoom: Math.max(map.getZoom(), 15.7),
    padding: { top: 56, bottom: 32, left: 0, right: 0 },
    duration: duration(),
  });
}

function buttonMarker(className: string, label: string, onClick: () => void) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.title = label;
  button.setAttribute("aria-label", label);
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    onClick();
  });
  return button;
}

export default function StoreMap(props: Props) {
  const { lang, stores, selected, userPosition, locate } = props;
  const pickMode = !!props.onPick;
  const latest = useRef(props);
  latest.current = props;
  const [attempt, retry] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const root = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LibreMap>(null);
  const cameraAction = useRef(0);
  const markers = useRef(new Map<string, Marker>());
  const refresh = useRef<() => void>(() => {});

  useEffect(() => {
    if (!root.current) return;
    let map: LibreMap;
    try {
      map = new LibreMap({
        container: root.current,
        style: "/maps/voic-places.json",
        center: germany,
        zoom: 6.5,
        minZoom: 4,
        maxZoom: 18,
        pitchWithRotate: false,
        dragRotate: false,
        touchPitch: false,
        scrollZoom: false,
        attributionControl: {
          compact: false,
          customAttribution: [
            '<a href="https://geomis.geoportal-th.de/geonetwork/csw-geomis/api/records/318d592d-807b-47d4-8cbe-8be22cc6f12b" target="_blank" rel="noopener">© GDI-Th</a>',
            '<a href="/maps/positron-license.txt" target="_blank" rel="noopener">Style credits</a>',
          ],
        },
        fadeDuration: 150,
      });
    } catch {
      setStatus("error");
      return;
    }
    mapRef.current = map;
    const currentMarkers = markers.current;
    map.getCanvas().setAttribute("aria-label", pick(lang, "خريطة نقاط البيع", "Points of sale map"));
    map.touchZoomRotate.disableRotation();
    let wasVisible = true;
    const ro = new ResizeObserver(() => {
      const visible = !!(root.current?.clientWidth && root.current.clientHeight);
      if (visible) {
        map.resize();
        if (!wasVisible && map.getSource(sourceId)) {
          const active = latest.current.stores.find(({ id }) => id === latest.current.selected);
          if (active && !pickMode) focusStore(map, active);
          else fitStores(map, latest.current.stores);
        }
      }
      wasVisible = visible;
    });
    ro.observe(root.current);
    const canvas = map.getContainer();
    const setBusy = () => canvas.setAttribute("aria-busy", "true");
    setBusy();
    map.on("movestart", setBusy);
    map.on("idle", () => canvas.setAttribute("aria-busy", "false"));
    map.on("error", () => setStatus("error"));
    const loadTimer = window.setTimeout(() => setStatus((state) => state === "loading" ? "error" : state), 14000);

    const renderMarkers = () => {
      const source = map.getSource<GeoJSONSource>(sourceId);
      if (!source || !map.isSourceLoaded(sourceId)) return;
      const { stores, selected } = latest.current;
      const objects = new Map(stores.map((store) => [store.id, store]));
      const visible = new Set<string>();
      const bounds = map.getBounds();
      const renderStore = (store: MapStore) => {
        const id = store.id;
        visible.add(id);
        let marker = currentMarkers.get(id);
        if (!marker) {
          const label = store.approximate ? store.name + " · " + pick(lang, "موقع تقريبي", "Approximate location") : store.name;
          const button = buttonMarker("locator-pin", label, () => latest.current.onSelect?.(id));
          const namespace = "http://www.w3.org/2000/svg";
          const icon = document.createElementNS(namespace, "svg");
          icon.setAttribute("viewBox", "0 0 24 24");
          icon.setAttribute("aria-hidden", "true");
          const outline = document.createElementNS(namespace, "path");
          outline.setAttribute("d", storeIconPath);
          icon.append(outline);
          button.append(icon);
          button.dataset.storeId = id;
          if (pickMode) button.tabIndex = -1;
          const siblings = stores.filter(({ position }) => position[0] === store.position[0] && position[1] === store.position[1]);
          const offset = (siblings.indexOf(store) - (siblings.length - 1) / 2) * 28;
          marker = new Marker({ element: button, anchor: "center", offset: [offset, 0] })
            .setLngLat(store.position).addTo(map);
          currentMarkers.set(id, marker);
        }
        const current = marker.getLngLat();
        if (current.lng !== store.position[0] || current.lat !== store.position[1])
          marker.setLngLat(store.position);
        const button = marker.getElement();
        button.classList.toggle("is-approximate", store.approximate);
        button.classList.toggle("is-selected", selected === id);
        button.setAttribute("aria-pressed", String(selected === id));
      };
      for (const feature of map.querySourceFeatures(sourceId)) {
        if (feature.geometry.type !== "Point") continue;
        const [lng, lat] = feature.geometry.coordinates;
        if (!bounds.contains([lng, lat])) continue;
        const { cluster, cluster_id: clusterId, point_count: count, id } = feature.properties;
        if (!cluster) {
          const store = objects.get(id);
          if (store) renderStore(store);
          continue;
        }
        const key = "cluster-" + clusterId;
        if (visible.has(key)) continue;
        visible.add(key);
        if (currentMarkers.has(key)) continue;
        const pos: Coordinates = [lng, lat];
        const label = pick(lang, "وسّع مجموعة من " + count + " متاجر", "Expand cluster of " + count + " stores");
        const button = buttonMarker("locator-cluster", label, () => {
          const requested = ++cameraAction.current;
          void source.getClusterExpansionZoom(clusterId)
            .then((zoom) => {
              if (requested === cameraAction.current && mapRef.current === map)
                map.easeTo({ center: pos, zoom, duration: duration() });
            })
            .catch(() => refresh.current());
        });
        button.textContent = String(count);
        currentMarkers.set(key, new Marker({ element: button }).setLngLat(pos).addTo(map));
      }
      const focus = selected && objects.get(selected);
      if (focus && bounds.contains(focus.position)) renderStore(focus);
      for (const [key, marker] of currentMarkers) {
        if (visible.has(key)) continue;
        marker.remove();
        currentMarkers.delete(key);
      }
    };

    refresh.current = renderMarkers;
    map.on("load", () => {
      map.addSource(sourceId, {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
        cluster: !pickMode,
        clusterMaxZoom: 14,
        clusterRadius: 49,
      });
      // Keep the clustered source in the render pipeline. The visible markers are HTML buttons.
      map.addLayer({
        id: "voic-store-source-layer", type: "circle", source: sourceId,
        paint: { "circle-opacity": 0, "circle-radius": 1 },
      });
      map.on("render", renderMarkers);
      setStatus((state) => state === "error" ? state : "ready");
      window.clearTimeout(loadTimer);
    });
    if (pickMode) {
      map.getCanvas().style.cursor = "crosshair";
      map.on("click", ({ lngLat }) =>
        latest.current.onPick?.([Number(lngLat.wrap().lng.toFixed(6)), Number(lngLat.lat.toFixed(6))]));
    }
    return () => {
      window.clearTimeout(loadTimer);
      ro.disconnect();
      currentMarkers.clear();
      map.remove();
      mapRef.current = null;
      refresh.current = () => {};
    };
  }, [attempt, lang, pickMode]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || status !== "ready") return;
    const source = map.getSource<GeoJSONSource>(sourceId);
    ++cameraAction.current;
    source?.setData({
      type: "FeatureCollection",
      features: stores.map((store) => ({
        type: "Feature", properties: { id: store.id },
        geometry: { type: "Point", coordinates: store.position },
      })),
    });
    if (root.current?.clientWidth && (!pickMode || stores.length)) fitStores(map, stores, !pickMode);
  }, [stores, status, pickMode]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || status !== "ready" || pickMode || !root.current?.clientWidth) return;
    const store = stores.find(({ id }) => id === selected);
    if (store) {
      ++cameraAction.current;
      focusStore(map, store);
    }
    refresh.current();
  }, [selected, stores, status, pickMode]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !userPosition || status !== "ready") return;
    const location = document.createElement("span");
    location.className = "locator-user-dot";
    const marker = new Marker({ element: location }).setLngLat(userPosition).addTo(map);
    if (map.getBounds().contains(userPosition))
      map.easeTo({ center: userPosition, duration: duration() });
    return () => { marker.remove(); };
  }, [userPosition, status]);

  const action = (label: string, icon: "plus" | "minus" | "fit" | "locate", run: () => void) => (
    <button type="button" title={label} aria-label={label} onClick={run}><LocatorIcon name={icon} /></button>
  );
  return (
    <div className={"locator-map-view" + (pickMode ? " locator-map-picker" : "")}>
      <div className="locator-map-canvas" ref={root} dir="ltr" />
      {status === "ready" && (
        <div className="locator-map-tools" role="group" aria-label={pick(lang, "أدوات الخريطة", "Map controls")}>
          {action(pick(lang, "تكبير", "Zoom in"), "plus", () => mapRef.current?.zoomIn({ duration: duration() }))}
          {action(pick(lang, "تصغير", "Zoom out"), "minus", () => mapRef.current?.zoomOut({ duration: duration() }))}
          {action(pick(lang, "إظهار جميع المواقع", "Fit all locations"), "fit", () => {
            ++cameraAction.current;
            if (mapRef.current) fitStores(mapRef.current, stores, true);
          })}
          {locate && action(pick(lang, "استخدم موقعي", "Use my location"), "locate", locate)}
        </div>
      )}
      {status !== "ready" && (
        <div className="locator-map-notice" role="status">
          <div>
            <LocatorIcon name="map" size={27} />
            <strong>{status === "loading" ? pick(lang, "جارٍ تحميل الخريطة…", "Loading map…")
              : pick(lang, "الخريطة غير متاحة الآن", "The map is unavailable")}</strong>
            {status === "error" && <>
              <p>{pickMode ? pick(lang, "يمكنك إدخال الإحداثيات يدويًا.", "You can still enter coordinates.")
                : pick(lang, "يمكنك متابعة البحث وفتح الاتجاهات من قائمة المتاجر.", "You can still find stores and open directions from the list.")}</p>
              <button type="button" className="locator-outline" onClick={() => { setStatus("loading"); retry(attempt + 1); }}>
                {pick(lang, "إعادة المحاولة", "Retry map")}
              </button>
            </>}
          </div>
        </div>
      )}
    </div>
  );
}
