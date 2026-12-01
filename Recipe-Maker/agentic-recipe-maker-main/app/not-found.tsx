import Link from 'next/link';
import { Metadata } from 'next';
import Image from 'next/image';

export const metadata: Metadata = {
  title: 'Page Not Found - ChefMate',
  description: 'The page you are looking for does not exist.',
};

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 text-center bg-gradient-to-b from-amber-50/80 to-white">
      <div className="max-w-md w-full p-8">
        <div className="mb-6 flex justify-center">
          <Image 
            src="/baba-removebg.png" 
            alt="ChefMate" 
            width={180} 
            height={180}
            priority
          />
        </div>
        <h1 className="text-3xl font-bold mb-4">Page Not Found</h1>
        <p className="text-gray-600 mb-8">
          ChefMate cannot find this page in the recipe book. 
          When a recipe takes a wrong turn, the best thing is to head back to the kitchen where the good food is simmering!
        </p>
        <Link 
          href="/" 
          className="inline-block px-6 py-2 bg-amber-600 text-white font-medium rounded-xl hover:bg-amber-700 transition-colors"
        >
          Return to Kitchen
        </Link>
      </div>
    </div>
  );
} 