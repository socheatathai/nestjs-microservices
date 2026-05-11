import {
  CorrelationIdMiddleware,
  CORRELATION_ID_HEADER,
} from './correlation-id.middleware';

describe('CorrelationIdMiddleware', () => {
  let middleware: CorrelationIdMiddleware;

  beforeEach(() => {
    middleware = new CorrelationIdMiddleware();
  });

  it('should generate a correlation ID if not provided', () => {
    const req: any = { headers: {} };
    const res: any = { setHeader: jest.fn() };
    const next = jest.fn();

    middleware.use(req, res, next);

    expect(req.headers[CORRELATION_ID_HEADER]).toBeDefined();
    expect(typeof req.headers[CORRELATION_ID_HEADER]).toBe('string');
    expect(req.headers[CORRELATION_ID_HEADER].length).toBeGreaterThan(0);
    expect(res.setHeader).toHaveBeenCalledWith(
      CORRELATION_ID_HEADER,
      req.headers[CORRELATION_ID_HEADER],
    );
    expect(next).toHaveBeenCalled();
  });

  it('should preserve existing correlation ID', () => {
    const existingId = 'my-custom-correlation-id';
    const req: any = { headers: { [CORRELATION_ID_HEADER]: existingId } };
    const res: any = { setHeader: jest.fn() };
    const next = jest.fn();

    middleware.use(req, res, next);

    expect(req.headers[CORRELATION_ID_HEADER]).toBe(existingId);
    expect(res.setHeader).toHaveBeenCalledWith(
      CORRELATION_ID_HEADER,
      existingId,
    );
    expect(next).toHaveBeenCalled();
  });
});
