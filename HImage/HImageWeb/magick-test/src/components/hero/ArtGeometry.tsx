import { useEffect, useRef } from 'react';

export function ArtGeometry() {
  const containerRef = useRef<HTMLDivElement>(null);
  const mouseRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    let cleanup: (() => void) | undefined;

    const init = async () => {
      const THREE = await import('three');

      const container = containerRef.current;
      if (!container) return;

      const width = container.clientWidth || 500;
      const height = container.clientHeight || 500;

      const scene = new THREE.Scene();

      const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
      camera.position.set(0, 0, 5);

      const renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
      });
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      container.appendChild(renderer.domElement);

      // Create torus knot with glass-like material
      const geometry = new THREE.TorusKnotGeometry(1.2, 0.4, 128, 32);
      const material = new THREE.MeshPhysicalMaterial({
        color: 0xc84b31,
        metalness: 0.1,
        roughness: 0.2,
        transparent: true,
        opacity: 0.85,
        clearcoat: 0.4,
        clearcoatRoughness: 0.2,
        emissive: 0xc84b31,
        emissiveIntensity: 0.08,
      });
      const knot = new THREE.Mesh(geometry, material);
      scene.add(knot);

      // Secondary smaller geometry
      const geo2 = new THREE.IcosahedronGeometry(0.5, 0);
      const mat2 = new THREE.MeshPhysicalMaterial({
        color: 0x2d6a7b,
        metalness: 0.2,
        roughness: 0.15,
        transparent: true,
        opacity: 0.6,
        clearcoat: 0.3,
      });
      const icosa = new THREE.Mesh(geo2, mat2);
      icosa.position.set(2.2, -1.5, -1);
      scene.add(icosa);

      // Particles
      const particlesGeo = new THREE.BufferGeometry();
      const particleCount = 60;
      const positions = new Float32Array(particleCount * 3);
      for (let i = 0; i < particleCount * 3; i++) {
        positions[i] = (Math.random() - 0.5) * 12;
      }
      particlesGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const particlesMat = new THREE.PointsMaterial({
        color: 0xd4a843,
        size: 0.04,
        transparent: true,
        opacity: 0.5,
      });
      const particles = new THREE.Points(particlesGeo, particlesMat);
      scene.add(particles);

      // Animation loop
      let animationId: number;
      const animate = () => {
        animationId = requestAnimationFrame(animate);

        const targetRotX = mouseRef.current.y * 0.005;
        const targetRotY = mouseRef.current.x * 0.005;

        knot.rotation.x += (targetRotX - knot.rotation.x + 0.3) * 0.05;
        knot.rotation.y += (targetRotY - knot.rotation.y + 0.5) * 0.05;
        icosa.rotation.x += 0.01;
        icosa.rotation.y += 0.02;
        particles.rotation.y += 0.002;

        renderer.render(scene, camera);
      };
      animate();

      // Mouse parallax
      const handleMouseMove = (event: MouseEvent) => {
        const rect = container.getBoundingClientRect();
        mouseRef.current = {
          x: (event.clientX - rect.left - width / 2) / width,
          y: (event.clientY - rect.top - height / 2) / height,
        };
      };
      window.addEventListener('mousemove', handleMouseMove);

      // Resize
      const handleResize = () => {
        const w = container.clientWidth || 500;
        const h = container.clientHeight || 500;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      window.addEventListener('resize', handleResize);

      cleanup = () => {
        cancelAnimationFrame(animationId);
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('resize', handleResize);
        geometry.dispose();
        material.dispose();
        geo2.dispose();
        mat2.dispose();
        particlesGeo.dispose();
        particlesMat.dispose();
        renderer.dispose();
        if (container.contains(renderer.domElement)) {
          container.removeChild(renderer.domElement);
        }
      };
    };

    init();

    return () => cleanup?.();
  }, []);

  return (
    <div
      ref={containerRef}
      className="hero-three"
      aria-hidden="true"
    />
  );
}
