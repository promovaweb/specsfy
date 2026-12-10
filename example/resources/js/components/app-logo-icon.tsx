import type { SVGAttributes } from 'react';

/** Geometric calendar mark for Agenda Clara. */
export default function AppLogoIcon(props: SVGAttributes<SVGElement>) {
    return (
        <svg
            {...props}
            viewBox="0 0 32 32"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
        >
            <rect
                x="4"
                y="6"
                width="24"
                height="22"
                rx="6"
                stroke="currentColor"
                strokeWidth="2.4"
            />
            <path
                d="M11 3.5V8.5M21 3.5V8.5M4.5 13H27.5"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
            />
            <path
                d="M11.5 19.5L14.7 22.5L20.8 16.5"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}
