import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import "../styles/globe.css";

const RADIUS = 1;
const ROTATE_MS = 1200;
const MIN_SIZE = 200;
// Single longitude correction constant (in degrees) if a texture is ever offset.
const TEXTURE_LON_OFFSET_DEG = 0;

// Converts latitude and longitude in degrees to a point on the sphere.
// Matches Three.js SphereGeometry's default equirectangular UV mapping:
// lon=0 -> +X, lon=+90E -> -Z, lon=-90W -> +Z, lon=+/-180 -> -X.
export function latLonToVector3(lat, lon, radius = RADIUS) {
  const phi = THREE.MathUtils.degToRad(lat);
  const lambda = THREE.MathUtils.degToRad(lon + TEXTURE_LON_OFFSET_DEG);
  return new THREE.Vector3(
    radius * Math.cos(phi) * Math.cos(lambda),
    radius * Math.sin(phi),
    -radius * Math.cos(phi) * Math.sin(lambda),
  );
}

function isValidCoord(lat, lon) {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lon) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lon) <= 180
  );
}

// Latitude and longitude lines every 30 degrees, using the same formula as the marker.
function buildGraticule() {
  const points = [];
  const segments = 96;
  for (let lat = -60; lat <= 60; lat += 30) {
    for (let i = 0; i < segments; i++) {
      const a = (i / segments) * 360 - 180;
      const b = ((i + 1) / segments) * 360 - 180;
      points.push(
        latLonToVector3(lat, a, 1.002),
        latLonToVector3(lat, b, 1.002),
      );
    }
  }
  for (let lon = -180; lon < 180; lon += 30) {
    for (let i = 0; i < segments; i++) {
      const a = (i / segments) * 180 - 90;
      const b = ((i + 1) / segments) * 180 - 90;
      points.push(
        latLonToVector3(a, lon, 1.002),
        latLonToVector3(b, lon, 1.002),
      );
    }
  }
  return new THREE.BufferGeometry().setFromPoints(points);
}

// Reads a theme token from CSS custom properties on :root.
function readThemeColor(tokenName) {
  const color = new THREE.Color();
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(tokenName)
    .trim();
  if (value) {
    try {
      color.setStyle(value);
    } catch {
      /* leave neutral */
    }
  }
  return color;
}

export default function GlobePopup({
  location,
  weather,
  weatherError,
  weatherLoading,
  onRetryWeather,
  onClose,
  textureUrl,
}) {
  const { lat, lon, name } = location;
  const valid = isValidCoord(lat, lon);

  const hostRef = useRef(null);
  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const [status, setStatus] = useState(() =>
    textureUrl ? "loading" : "ready",
  );

  // Keep the latest onClose without re-attaching listeners on every render.
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // Focus the close button on open, and return focus to the trigger on close.
  useEffect(() => {
    const previous = document.activeElement;
    closeRef.current?.focus();
    return () => {
      if (previous && typeof previous.focus === "function") {
        previous.focus();
      }
    };
  }, []);

  // Lock page scroll while open.
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  // Escape closes the popup, and Tab stays trapped inside it.
  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === "Escape") {
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = dialogRef.current.querySelectorAll(
        'button:not([disabled]), a[href], input, [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  // Build the scene, rotate to the location using marker world direction, and clean up fully.
  useEffect(() => {
    const host = hostRef.current;
    if (!host || !valid) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setStatus("no-webgl");
      return undefined;
    }

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    camera.position.set(0, 0, 3.2);

    // Neutral white illumination so the local Earth texture renders accurately.
    const lightColor = new THREE.Color().setRGB(1, 1, 1);
    scene.add(new THREE.AmbientLight(lightColor, 1.35));
    const sun = new THREE.DirectionalLight(lightColor, 1.15);
    sun.position.set(2, 2, 3);
    scene.add(sun);

    const globe = new THREE.Group();
    scene.add(globe);

    const sphereGeometry = new THREE.SphereGeometry(RADIUS, 64, 64);
    const sphereMaterial = new THREE.MeshStandardMaterial({
      color: readThemeColor("--border"),
      roughness: 0.9,
      metalness: 0.0,
    });
    globe.add(new THREE.Mesh(sphereGeometry, sphereMaterial));

    const gridGeometry = buildGraticule();
    const gridMaterial = new THREE.LineBasicMaterial({
      color: readThemeColor("--text"),
      transparent: true,
      opacity: 0.18,
    });
    globe.add(new THREE.LineSegments(gridGeometry, gridMaterial));

    const markerLocal = latLonToVector3(lat, lon, RADIUS);
    const markerGeometry = new THREE.SphereGeometry(0.036, 16, 16);
    const markerMaterial = new THREE.MeshBasicMaterial({
      color: readThemeColor("--accent"),
    });
    const marker = new THREE.Mesh(markerGeometry, markerMaterial);
    marker.position.copy(markerLocal).multiplyScalar(1.028);
    globe.add(marker);

    // Compute the marker's world direction and build the quaternion rotating it to (0, 0, 1).
    globe.updateMatrixWorld(true);
    const startQuat = globe.quaternion.clone();
    const worldDir = new THREE.Vector3();
    marker.getWorldPosition(worldDir).normalize();
    const targetDir = new THREE.Vector3(0, 0, 1);
    const deltaQuat = new THREE.Quaternion().setFromUnitVectors(
      worldDir,
      targetDir,
    );
    const endQuat = new THREE.Quaternion().multiplyQuaternions(
      deltaQuat,
      startQuat,
    );

    let disposed = false;
    let frameId = 0;
    let loadedTexture = null;

    function render() {
      if (!disposed) renderer.render(scene, camera);
    }

    function sizeTo(width) {
      const size = Math.max(MIN_SIZE, Math.round(width));
      renderer.setSize(size, size, false);
      render();
    }

    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width;
      if (width) sizeTo(width);
    });
    observer.observe(host);
    sizeTo(host.clientWidth || MIN_SIZE);

    function onContextLost(event) {
      event.preventDefault();
      cancelAnimationFrame(frameId);
      setStatus("lost");
    }
    renderer.domElement.addEventListener("webglcontextlost", onContextLost);

    if (textureUrl) {
      new THREE.TextureLoader().load(
        textureUrl,
        (texture) => {
          if (disposed) {
            texture.dispose();
            return;
          }
          texture.colorSpace = THREE.SRGBColorSpace;
          sphereMaterial.map = texture;
          sphereMaterial.color.setRGB(1, 1, 1);
          sphereMaterial.needsUpdate = true;
          loadedTexture = texture;
          render();
          setStatus("ready");
        },
        undefined,
        () => {
          if (!disposed) setStatus("texture-error");
        },
      );
    }

    // Animate once to the target location (~1.2s), or jump immediately when reduced motion is preferred.
    const duration = reduceMotion ? 0 : ROTATE_MS;
    const startTime = performance.now();

    function tick(now) {
      const t = duration === 0 ? 1 : Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      globe.quaternion.slerpQuaternions(startQuat, endQuat, eased);
      render();
      if (t < 1 && !disposed) {
        frameId = requestAnimationFrame(tick);
      }
    }
    frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      observer.disconnect();
      renderer.domElement.removeEventListener(
        "webglcontextlost",
        onContextLost,
      );
      sphereGeometry.dispose();
      sphereMaterial.dispose();
      gridGeometry.dispose();
      gridMaterial.dispose();
      markerGeometry.dispose();
      markerMaterial.dispose();
      loadedTexture?.dispose();
      renderer.forceContextLoss();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [lat, lon, textureUrl, valid]);

  const overlay = !valid
    ? "This location has invalid coordinates."
    : status === "loading"
      ? "Loading globe…"
      : status === "no-webgl"
        ? "3D view is not supported on this device."
        : status === "lost"
          ? "3D view stopped. Close and reopen to try again."
          : null;

  const fmt = (value, unit) =>
    value == null || Number.isNaN(Number(value))
      ? "—"
      : `${Math.round(Number(value) * 10) / 10}${unit}`;

  return (
    <div
      className="globe-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCloseRef.current();
      }}
    >
      <section
        ref={dialogRef}
        className="globe-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="globe-title"
        aria-describedby="globe-coords"
      >
        <header className="globe-head">
          <h2 id="globe-title">{name}</h2>
          <button
            ref={closeRef}
            type="button"
            className="globe-close"
            onClick={() => onCloseRef.current()}
            aria-label="Close weather globe"
          >
            ×
          </button>
        </header>

        <div className="globe-stage">
          <div ref={hostRef} className="globe-canvas-host" aria-hidden="true" />
          {overlay && (
            <p className="globe-status" role="status">
              {overlay}
            </p>
          )}
        </div>

        {status === "texture-error" && (
          <p className="globe-note" role="status">
            The map image failed to load, so the grid is shown instead.
          </p>
        )}

        <p id="globe-coords" className="globe-coords">
          {valid
            ? `${lat.toFixed(2)}°, ${lon.toFixed(2)}°`
            : "Coordinates unavailable"}
        </p>

        {weatherLoading ? (
          <p className="globe-note" role="status">
            Loading current weather…
          </p>
        ) : weatherError ? (
          <div className="globe-error" role="alert">
            <p className="globe-note">{weatherError}</p>
            {onRetryWeather && (
              <button
                type="button"
                className="globe-retry"
                onClick={onRetryWeather}
              >
                Retry
              </button>
            )}
          </div>
        ) : weather ? (
          <dl className="globe-weather">
            <div>
              <dt>Temperature</dt>
              <dd>{fmt(weather.temperature, "°C")}</dd>
            </div>
            <div>
              <dt>Feels like</dt>
              <dd>{fmt(weather.apparentTemperature, "°C")}</dd>
            </div>
            <div>
              <dt>Condition</dt>
              <dd>{weather.condition ?? "—"}</dd>
            </div>
            <div>
              <dt>Humidity</dt>
              <dd>{fmt(weather.humidity, "%")}</dd>
            </div>
            <div>
              <dt>Wind</dt>
              <dd>{fmt(weather.windSpeed, " km/h")}</dd>
            </div>
            <div>
              <dt>Precipitation</dt>
              <dd>{fmt(weather.precipitation, " mm")}</dd>
            </div>
          </dl>
        ) : (
          <p className="globe-note">
            Weather for this location has not loaded yet.
          </p>
        )}
      </section>
    </div>
  );
}
