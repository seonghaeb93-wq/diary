// 화면을 그리다 오류가 나도 필기를 파일로 건질 수 있게 하는 마지막 화면.
import { Component, type ReactNode } from 'react';
import { exportBackup } from '../store/backup';

export class Rescue extends Component<{ children: ReactNode }, { failed: boolean; message: string }> {
  state = { failed: false, message: '' };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error('화면을 그리지 못했습니다.', error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="rescue" role="alert">
        <h1>화면을 그리지 못했어요</h1>
        <p>필기는 이 기기에 그대로 있습니다. 먼저 백업 파일을 받아 두고 새로 열어 주세요.</p>
        <button onClick={() => exportBackup().then((message) => this.setState({ message }), () => this.setState({ message: '백업을 만들지 못했습니다.' }))}>
          백업 내보내기
        </button>
        <button onClick={() => location.reload()}>새로 열기</button>
        <p>{this.state.message}</p>
      </div>
    );
  }
}
