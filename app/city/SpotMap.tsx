import { useEffect, useRef, useState } from "react";
import type { Map as LeafletMap, CircleMarker } from "leaflet";
import "leaflet/dist/leaflet.css";
import type { T } from "./common";

interface Props {
  lat: number;
  lng: number;
  t: T;
  pick?: (lat: number, lng: number) => void;
}
export function SpotMap({ lat, lng, t, pick }: Props) {
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const ref = useRef<{ map: LeafletMap; marker: CircleMarker }>();
  const callback = useRef(pick);
  callback.current = pick;
  const position = useRef({ lat, lng });
  position.current = { lat, lng };
  useEffect(() => {
    if (!open) return;
    let closed = false;
    void import("leaflet")
      .then((L) => {
        if (closed || !box.current) return;
        const point = position.current;
        const valid = Number.isFinite(point.lat + point.lng);
        const map = L.map(box.current, { scrollWheelZoom: false }).setView(
          valid ? point : [35.6812, 139.7671],
          valid ? 17 : 12
        );
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
          maxZoom: 19,
        })
          .on("tileerror", () => setFailed(true))
          .addTo(map);
        const marker = L.circleMarker([0, 0], {
          radius: 10,
          weight: 3,
          color: "#fff",
          fillColor: "#df4f2a",
          fillOpacity: 1,
        });
        if (valid) marker.setLatLng(point).addTo(map);
        ref.current = { map, marker };
        map.on("click", (e) => callback.current?.(+e.latlng.lat.toFixed(6), +e.latlng.wrap().lng.toFixed(6)));
      })
      .catch(() => setFailed(true));
    return () => {
      closed = true;
      ref.current?.map.remove();
      ref.current = undefined;
    };
  }, [open]);
  useEffect(() => {
    if (!ref.current) return;
    const { marker, map } = ref.current;
    if (!Number.isFinite(lat + lng)) {
      marker.remove();
      return;
    }
    marker.setLatLng([lat, lng]).addTo(map);
    if (!map.getBounds().contains([lat, lng])) map.setView([lat, lng], 17);
  }, [lat, lng]);
  return (
    <div>
      <button
        type="button"
        onClick={() => {
          setOpen(!open);
          setFailed(false);
        }}
      >
        {open
          ? t("收起地图", "地図を閉じる")
          : pick
          ? t("地图选点", "地図で指定")
          : t("展开地图", "地図を開く")}
      </button>
      {open && (
        <>
          <div ref={box} style={{ height: 285, marginTop: 10, isolation: "isolate" }} />
          {failed && (
            <p>
              {t(
                "地图加载失败，请检查网络或用外部地图核对。",
                "地図を読み込めません。通信状況を確認するか、外部の地図をご利用ください。"
              )}
            </p>
          )}
        </>
      )}
    </div>
  );
}
