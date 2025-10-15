import React, { useState, useCallback, ChangeEvent, FormEvent, useEffect, FC, ReactNode } from 'react';
import { AspectRatio, Resolution } from './types';
import { generateVideo, fileToGenerativePart } from './services/geminiService';
import { VeoIcon, UploadIcon, DownloadIcon, SparklesIcon, XCircleIcon } from './components/Icon';

// Sub-components defined outside the main component to prevent re-creation on re-renders

interface ConfigOptionProps<T> {
  label: string;
  value: T;
  currentValue: T;
  onSelect: (value: T) => void;
  children?: ReactNode;
}

// FIX: Removed the `extends string` constraint to allow boolean and other types for values.
const ConfigOption = <T,>({ label, value, currentValue, onSelect, children }: ConfigOptionProps<T>) => (
  <button
    type="button"
    onClick={() => onSelect(value)}
    className={`flex-1 px-4 py-2 text-sm font-medium rounded-md transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-brand-surface focus:ring-brand-purple-light ${
      currentValue === value
        ? 'bg-brand-purple text-white shadow-lg'
        : 'bg-gray-700 text-brand-subtle hover:bg-gray-600'
    }`}
  >
    {children || label}
  </button>
);

const LoadingIndicator: FC<{ message: string }> = ({ message }) => (
    <div className="flex flex-col items-center justify-center text-center p-8 bg-brand-surface/50 rounded-lg">
      <SparklesIcon className="w-16 h-16 text-brand-purple-light animate-pulse-fast" />
      <h3 className="mt-4 text-xl font-semibold text-brand-text">Generating Your Masterpiece...</h3>
      <p className="mt-2 text-sm text-brand-subtle">{message}</p>
    </div>
);

const VideoResult: FC<{ url: string }> = ({ url }) => (
  <div className="w-full space-y-4">
    <video src={url} controls autoPlay loop className="w-full rounded-lg shadow-2xl aspect-video bg-black"></video>
    <a
      href={url}
      download={`veo-generated-video-${Date.now()}.mp4`}
      className="w-full flex items-center justify-center gap-2 px-6 py-3 font-semibold text-white bg-brand-purple rounded-lg shadow-md hover:bg-brand-purple-light transition-transform duration-200 transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-brand-surface focus:ring-brand-purple-light"
    >
      <DownloadIcon className="w-5 h-5" />
      Download Video
    </a>
  </div>
);


export default function App() {
  const [prompt, setPrompt] = useState<string>('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>(AspectRatio.SixteenNine);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [resolution, setResolution] = useState<Resolution>(Resolution.HD1080p);

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loadingMessage, setLoadingMessage] = useState<string>('');
  const [generatedVideoUrl, setGeneratedVideoUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Clean up object URLs to prevent memory leaks
    return () => {
      if (imagePreview) URL.revokeObjectURL(imagePreview);
      if (generatedVideoUrl) URL.revokeObjectURL(generatedVideoUrl);
    };
  }, [imagePreview, generatedVideoUrl]);

  const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (imagePreview) {
        URL.revokeObjectURL(imagePreview);
      }
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const removeImage = () => {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(null);
    setImagePreview(null);
  }

  const handleSubmit = useCallback(async (e: FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || isLoading) return;

    setIsLoading(true);
    setError(null);
    setGeneratedVideoUrl(null);
    setLoadingMessage("Preparing your request...");

    try {
      const imagePart = imageFile ? await fileToGenerativePart(imageFile) : undefined;
      const videoUrl = await generateVideo({
        prompt,
        image: imagePart,
        aspectRatio,
        soundEnabled,
        resolution,
        onStatusUpdate: setLoadingMessage,
      });
      setGeneratedVideoUrl(videoUrl);
    } catch (err: any) {
      setError(err.message || 'An unknown error occurred.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, [prompt, imageFile, aspectRatio, soundEnabled, resolution, isLoading]);

  return (
    <div className="min-h-screen bg-brand-bg font-sans p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <header className="flex items-center gap-4 mb-8">
          <VeoIcon className="w-12 h-12 text-brand-purple" />
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-brand-text">VEO3 Video Generator</h1>
            <p className="text-md text-brand-subtle">Bring your ideas to life with generative video</p>
          </div>
        </header>

        <main>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Control Panel */}
            <div className="flex flex-col gap-6 p-6 bg-brand-surface rounded-lg shadow-xl">
              <div>
                <label htmlFor="prompt" className="block text-sm font-medium text-brand-subtle mb-2">1. Your Prompt</label>
                <textarea
                  id="prompt"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="A futuristic cityscape at sunset, with flying cars weaving between holographic billboards. Can be plain text or JSON..."
                  rows={6}
                  className="w-full p-3 bg-gray-800 border-2 border-brand-muted rounded-md focus:ring-brand-purple-light focus:border-brand-purple-light transition duration-200 text-brand-text placeholder-brand-muted"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-brand-subtle mb-2">2. Reference Image (Optional)</label>
                <div className="mt-2 flex justify-center items-center w-full px-6 pt-5 pb-6 border-2 border-brand-muted border-dashed rounded-md">
                  {imagePreview ? (
                     <div className="relative group">
                        <img src={imagePreview} alt="Preview" className="h-40 rounded-md object-cover" />
                        <button
                          type="button"
                          onClick={removeImage}
                          className="absolute top-1 right-1 bg-black/50 p-1 rounded-full text-white opacity-0 group-hover:opacity-100 transition-opacity"
                          aria-label="Remove image"
                        >
                          <XCircleIcon className="w-5 h-5" />
                        </button>
                      </div>
                  ) : (
                    <div className="space-y-1 text-center">
                      <UploadIcon className="mx-auto h-12 w-12 text-brand-muted" />
                      <div className="flex text-sm text-gray-400">
                        <label htmlFor="file-upload" className="relative cursor-pointer bg-brand-surface rounded-md font-medium text-brand-purple-light hover:text-brand-purple focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-offset-brand-surface focus-within:ring-brand-purple-light">
                          <span>Upload a file</span>
                          <input id="file-upload" name="file-upload" type="file" className="sr-only" accept="image/*" onChange={handleImageChange} />
                        </label>
                        <p className="pl-1">or drag and drop</p>
                      </div>
                      <p className="text-xs text-gray-500">PNG, JPG, GIF up to 10MB</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-4">
                 <p className="block text-sm font-medium text-brand-subtle">3. Configuration</p>
                 <div className="space-y-3">
                    <div className="flex items-center gap-2">
                        <span className="w-24 text-sm font-medium text-brand-subtle">Aspect Ratio</span>
                        <div className="flex-1 flex gap-2">
                          <ConfigOption label="16:9" value={AspectRatio.SixteenNine} currentValue={aspectRatio} onSelect={setAspectRatio} />
                          <ConfigOption label="9:16" value={AspectRatio.NineSixteen} currentValue={aspectRatio} onSelect={setAspectRatio} />
                        </div>
                    </div>
                     <div className="flex items-center gap-2">
                        <span className="w-24 text-sm font-medium text-brand-subtle">Sound</span>
                         <div className="flex-1 flex gap-2">
                            <ConfigOption label="Enabled" value={true} currentValue={soundEnabled} onSelect={setSoundEnabled} />
                            <ConfigOption label="Disabled" value={false} currentValue={soundEnabled} onSelect={setSoundEnabled} />
                         </div>
                    </div>
                     <div className="flex items-center gap-2">
                        <span className="w-24 text-sm font-medium text-brand-subtle">Resolution</span>
                         <div className="flex-1 flex gap-2">
                            <ConfigOption label="1080p" value={Resolution.HD1080p} currentValue={resolution} onSelect={setResolution} />
                            <ConfigOption label="720p" value={Resolution.HD720p} currentValue={resolution} onSelect={setResolution} />
                         </div>
                    </div>
                 </div>
              </div>

              <button
                type="submit"
                disabled={isLoading || !prompt.trim()}
                className="w-full flex items-center justify-center gap-3 py-3 px-6 font-semibold text-white bg-brand-purple rounded-lg shadow-md hover:bg-brand-purple-light transition-all duration-200 transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-brand-surface focus:ring-brand-purple-light disabled:bg-brand-muted disabled:cursor-not-allowed disabled:transform-none"
              >
                {isLoading ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Generating...
                  </>
                ) : (
                  <>
                    <SparklesIcon className="w-5 h-5" />
                    Generate Video
                  </>
                )}
              </button>
            </div>

            {/* Output Panel */}
            <div className="flex items-center justify-center p-6 bg-brand-surface rounded-lg shadow-xl aspect-video">
              {isLoading && <LoadingIndicator message={loadingMessage} />}
              {error && (
                <div className="text-center text-red-400">
                    <XCircleIcon className="w-12 h-12 mx-auto mb-2" />
                    <p className="font-semibold">Generation Failed</p>
                    <p className="text-sm">{error}</p>
                </div>
              )}
              {!isLoading && !error && generatedVideoUrl && <VideoResult url={generatedVideoUrl} />}
              {!isLoading && !error && !generatedVideoUrl && (
                 <div className="text-center text-brand-muted">
                    <VeoIcon className="w-24 h-24 mx-auto" />
                    <p className="mt-4 text-lg">Your generated video will appear here.</p>
                 </div>
              )}
            </div>
          </form>
        </main>
      </div>
    </div>
  );
}