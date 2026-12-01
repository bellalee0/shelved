import { Link, Outlet } from 'react-router';
import { UserMenu } from '../features/auth/components/UserMenu';

/**
 * 게임 화면을 뺀 화면의 공통 레이아웃. 위에 고정 헤더(Shelved 로고 + 사용자 메뉴)를 그리고 아래에 화면을 그린다.
 * 게임 화면(Phaser 전체 화면)과 로그인·닉네임 화면(가운데 정렬 단독 화면)은 이 레이아웃 바깥에 둔다.
 */
export function AppLayout() {
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-paper">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-4">
          <Link to="/" className="text-lg font-bold">
            Shelved
          </Link>
          <UserMenu />
        </div>
      </header>
      <Outlet />
    </>
  );
}
