'use client'
import { SignIn } from '@clerk/nextjs';
import Image from 'next/image';

import { neobrutalism } from '@clerk/themes';

export default function LandingPage() {
    return (
<main className="flex items-center justify-center h-screen px-10 gap-24 max-md:flex-col max-md:h-auto">
 
         <section className="flex flex-col items-center">
 
             <Image
            src='/assets/logo.svg'
            width={300}
            height={300}
            alt="Logo"
            />

 
             <h1 className="text-2xl font-black lg:text-3xl">
            Your time, perfectly planned
            </h1>

 
             <p className="font-extralight">
            Join millions of professionals who easily book meetings with the #1 scheduling tool
            </p>

 
             <Image
            src='/assets/planning.svg'
            width={500}
            height={500}
            alt="Logo"
            />
        </section>
        
        <div className="mt-3">
            <SignIn
            routing="hash" // Keeps sign-in UI on the same page using hash-based routing
            appearance={{
                baseTheme: neobrutalism, 
            }}
            />
        </div>


        

        </main>
    )
}