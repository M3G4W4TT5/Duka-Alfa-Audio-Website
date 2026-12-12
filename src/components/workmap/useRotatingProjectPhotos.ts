import { useLayoutEffect, useRef, useState } from 'react';
import type { ProjectPhotos } from '../../data/workmap/intelligence-photos';

type Slot = 'wide' | 'detail';
type Gallery = { indexes: Record<Slot, number>; empty?: Slot; fading?: Slot };
type PhotoChange = { slot: Slot; gallery: Gallery };

const opposite = { wide: 'detail', detail: 'wide' } as const;
const rotationDelay = 3000;
const fadeDelay = 175;
const handoffDelay = 50;

export function useRotatingProjectPhotos(photos: ProjectPhotos | undefined, open: boolean) {
  const count = photos?.length ?? 0;
  const [gallery, setGallery] = useState<Gallery>(() => ({
    indexes: { wide: 0, detail: Math.ceil(count / 2) },
  }));
  const displayed = useRef(gallery);
  const nextSlot = useRef<Slot>('wide');

  useLayoutEffect(() => {
    if (!photos || photos.length < 2) return;
    const projectPhotos = photos;
    let timer = 0;
    let generation = 0;
    const unavailable = new Set<number>();
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');

    function cancel() {
      window.clearTimeout(timer);
      generation++;
    }

    function publish(next: Gallery) {
      displayed.current = next;
      setGallery(next);
    }

    function restore() {
      const { indexes, empty, fading } = displayed.current;
      if (empty || fading) publish({ indexes });
    }

    function schedule(callback: () => void, delay: number) {
      timer = window.setTimeout(() => { if (!document.hidden) callback(); }, delay);
    }

    function applyChanges(changes: PhotoChange[], followingSlot: Slot) {
      const [change, ...remaining] = changes;
      const { slot, gallery: next } = change;
      const commit = () => {
        publish(next);
        if (remaining.length) {
          const gap = motion.matches || next.empty === slot ? handoffDelay : fadeDelay;
          schedule(() => applyChanges(remaining, followingSlot), gap);
        } else {
          nextSlot.current = followingSlot;
          queueRotation();
        }
      };
      if (motion.matches || displayed.current.empty === slot) commit();
      else {
        publish({ ...displayed.current, fading: slot });
        schedule(commit, fadeDelay);
      }
    }

    function followingPhoto(index: number) {
      let next = (index + 1) % projectPhotos.length;
      while (unavailable.has(next)) next = (next + 1) % projectPhotos.length;
      return next;
    }

    function queueRotation() {
      if (document.hidden) return;
      const { indexes } = displayed.current;
      let lead = nextSlot.current;
      let other = opposite[lead];
      let changes: PhotoChange[];
      let targets: number[];

      if (projectPhotos.length - unavailable.size === 2) {
        const swapped = { wide: indexes.detail, detail: indexes.wide };
        // Vacate one slot, then update the pair while that slot is still empty.
        changes = [
          { slot: lead, gallery: { indexes, empty: lead } },
          { slot: other, gallery: { indexes: swapped, empty: lead } },
          { slot: lead, gallery: { indexes: swapped } },
        ];
        targets = [indexes[lead], indexes[other]];
      } else {
        let next = followingPhoto(indexes[lead]);
        // If a file was skipped, give the occupied slot a turn to clear the way.
        if (next === indexes[other]) {
          [lead, other] = [other, lead];
          next = followingPhoto(indexes[lead]);
        }
        changes = [{ slot: lead, gallery: { indexes: { ...indexes, [lead]: next } } }];
        targets = [next];
      }

      const pending = generation;
      // Start decoding as soon as the next changes are known, before fading any current image.
      const decoded = Promise.all(targets.map((index) => {
        const image = new Image();
        image.src = projectPhotos[index].src.replace('&w=1920&', '&w=480&');
        return image.decode();
      })).then(() => true, () => false);

      schedule(() => {
        void decoded.then((ready) => {
          if (pending !== generation || document.hidden) return;
          if (ready) applyChanges(changes, other);
          else {
            if (targets.length === 1) unavailable.add(targets[0]);
            queueRotation();
          }
        });
      }, rotationDelay);
    }

    if (!open) {
      restore();
      return;
    }
    const visibilityChanged = () => {
      cancel();
      restore();
      queueRotation();
    };
    queueRotation();
    document.addEventListener('visibilitychange', visibilityChanged);
    return () => {
      cancel();
      document.removeEventListener('visibilitychange', visibilityChanged);
    };
  }, [photos, open]);

  return gallery;
}
