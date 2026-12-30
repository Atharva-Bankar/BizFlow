import React from 'react';
import { AlertTriangle, RotateCcw, Home } from 'lucide-react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  handleGoHome = () => {
    window.location.href = '/dashboard';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="error-boundary-screen">
          <div className="error-boundary-card">
            <div className="error-boundary-icon">
              <AlertTriangle size={36} />
            </div>
            <h2>Something went wrong</h2>
            <p>
              An unexpected error occurred while rendering this view. Our team has been notified.
            </p>
            <div className="error-boundary-actions">
              <button className="btn btn-secondary" onClick={this.handleRetry}>
                <RotateCcw size={15} /> Try Again
              </button>
              <button className="btn btn-primary" onClick={this.handleGoHome}>
                <Home size={15} /> Back to Dashboard
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
