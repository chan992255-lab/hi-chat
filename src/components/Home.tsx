import { BookOpen, Code2, Languages, Lightbulb } from 'lucide-react';
import Logo from './Logo';

interface Props {
  onPick: (text: string) => void;
}

const SUGGESTIONS = [
  {
    icon: Code2,
    title: '코드 디버깅',
    prompt: '이 코드가 왜 오류가 나는지 알려줘:\n\n',
    hint: '오류 원인과 고치는 법',
  },
  {
    icon: BookOpen,
    title: '개념 1분 정리',
    prompt: '광합성 과정을 고등학교 수준으로 1분 안에 정리해줘.',
    hint: '핵심만 빠르게',
  },
  {
    icon: Languages,
    title: '영어 문장 다듬기',
    prompt: '이 영어 문장을 자연스럽게 고쳐줘:\n\n',
    hint: '더 자연스러운 표현으로',
  },
  {
    icon: Lightbulb,
    title: '아이디어 브레인스토밍',
    prompt: '주말에 혼자 할 수 있는 재미있는 활동 5가지를 추천해줘.',
    hint: '막힐 때 쓸 아이디어',
  },
];

export default function Home({ onPick }: Props) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center overflow-y-auto px-4 pb-4 pt-6">
      <div className="w-full max-w-chat">
        <div className="flex flex-col items-center text-center">
          <Logo size={52} className="animate-fadeUp drop-shadow-sm" />
          <h1 className="mt-5 text-[24px] font-semibold tracking-tight text-ink animate-fadeUp sm:text-[26px]">
            무엇을 도와드릴까요?
          </h1>
          <p className="mt-1.5 text-[13.5px] text-muted animate-fadeUp">
            질문을 입력하거나 아래에서 골라 시작해 보세요
          </p>
        </div>

        <div className="mt-7 grid grid-cols-2 gap-2 sm:gap-2.5">
          {SUGGESTIONS.map(({ icon: Icon, title, prompt, hint }) => (
            <button
              key={title}
              type="button"
              onClick={() => onPick(prompt)}
              className="group flex flex-col items-start gap-2 rounded-2xl border border-line p-3 text-left transition-colors hover:bg-[var(--hover)] active:scale-[0.99] sm:p-3.5"
            >
              <span className="grid h-8 w-8 place-items-center rounded-full bg-[var(--surface)] text-ink transition-colors group-hover:bg-[var(--surface-2)]">
                <Icon size={16} strokeWidth={1.9} />
              </span>
              <span className="block w-full">
                <span className="block text-[13px] font-medium leading-5 text-ink">{title}</span>
                <span className="mt-0.5 block text-[11.5px] leading-4 text-muted">{hint}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
