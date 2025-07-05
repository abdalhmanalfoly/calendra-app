import { SignIn } from '@clerk/nextjs';
import Image from 'next/image';

import { neobrutalism } from '@clerk/themes';


export default function Page() {
  return (
    <div className="flex flex-col items-center p-5 gap-10 animate-fade-in">
        <Image 
            src='/assets/logo.svg'
            alt='Clerk Logo'
            width={150}
            height={100}
            
        />
         <div className="mt-3">
                    <SignIn
                    routing="hash" // Keeps sign-in UI on the same page using hash-based routing
                    appearance={{
                        baseTheme: neobrutalism, 
                    }}
                    />
                </div>
    </div>
  );
}