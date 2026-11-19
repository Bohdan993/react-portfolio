import React, { useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

// A drag counts as a slide change past either threshold: a deliberate pull
// (distance) or a quick flick (speed).
export const DRAG_OFFSET_THRESHOLD_PX = 80;
export const DRAG_VELOCITY_THRESHOLD_PX_PER_S = 500;

const ELASTIC_PULL = 0.2;
// Lets the click that ends a drag be swallowed (see handleClickCapture)
// without blocking the next, separate click.
const CLICK_GUARD_RESET_MS = 0;

// 1 = next (dragged left), -1 = previous (dragged right), 0 = stay.
// Distance wins over speed when it clears its threshold; a flick only counts
// when the distance did not.
export function getDragDirection(offset, velocity) {
    if (Math.abs(offset.x) > DRAG_OFFSET_THRESHOLD_PX) {
        return offset.x < 0 ? 1 : -1;
    }
    if (Math.abs(velocity.x) > DRAG_VELOCITY_THRESHOLD_PX_PER_S) {
        return velocity.x < 0 ? 1 : -1;
    }

    return 0;
}

// Wraps a carousel track so it can be dragged/swiped sideways. Constraints
// pin the track to its origin, so releasing snaps it back and only the slide
// change (via onNext/onPrev) is kept. Drag is an enhancement; the buttons and
// arrow keys stay the accessible path.
const DraggableTrack = ({ enabled, onNext, onPrev, className = '', children }) => {
    const shouldReduceMotion = useReducedMotion();
    const wasDraggedRef = useRef(false);

    const handleDragEnd = (event, { offset, velocity }) => {
        // The browser cancels the pointer when it takes over for a vertical
        // page scroll, and a cancel event carries bogus 0,0 coordinates, so
        // the "offset" would read as a huge swipe. That is a scroll, not a drag.
        if (event?.type === 'pointercancel') {
            return;
        }

        wasDraggedRef.current = true;
        setTimeout(() => {
            wasDraggedRef.current = false;
        }, CLICK_GUARD_RESET_MS);

        const direction = getDragDirection(offset, velocity);
        if (direction > 0) {
            onNext();
        } else if (direction < 0) {
            onPrev();
        }
    };

    // The click a mouse-up after dragging produces must not activate links or
    // buttons inside the cards.
    const handleClickCapture = (event) => {
        if (wasDraggedRef.current) {
            event.preventDefault();
            event.stopPropagation();
        }
    };

    if (!enabled) {
        return <div className={className}>{children}</div>;
    }

    return (
        <motion.div
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={shouldReduceMotion ? 0 : ELASTIC_PULL}
            dragMomentum={false}
            onDragEnd={handleDragEnd}
            onClickCapture={handleClickCapture}
            data-testid="testimonial-drag-track"
            // touch-pan-y keeps vertical page scrolling on touch screens;
            // grab cursors only where a mouse-like pointer exists.
            className={`touch-pan-y [@media(pointer:fine)]:cursor-grab [@media(pointer:fine)]:active:cursor-grabbing ${className}`}
        >
            {children}
        </motion.div>
    );
};

export default DraggableTrack;
