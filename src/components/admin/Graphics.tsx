// 관리자 화면의 로고: 로그인 화면(Logo)과 왼쪽 메뉴 맨 위(Icon). 꾸밈은 app/(payload)/custom.scss

export function Logo() {
  return (
    <div className="cubit-logo">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/cubit-logo.png" alt="" width={72} height={72} />
      <div>
        <p className="cubit-logo__name">CUBIT ENTERTAINMENT</p>
        <p className="cubit-logo__sub">관리자 · ADMIN</p>
      </div>
    </div>
  )
}

// 위쪽 경로 줄 맨 앞의 "첫 화면" 버튼: 정사각형 로고 + 회사 이름 (둘 다 눌러서 첫 화면으로)
export function Icon() {
  return (
    <span className="cubit-icon">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/cubit-logo.png" alt="" width={28} height={28} className="cubit-icon__logo" />
      <span className="cubit-icon__name">CUBIT ENTERTAINMENT</span>
    </span>
  )
}
