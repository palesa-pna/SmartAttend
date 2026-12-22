import os, io, csv, secrets
from datetime import datetime, timedelta, timezone
from functools import wraps
from flask import Flask, render_template, request, redirect, url_for, flash, abort, send_file, Response
from flask_login import LoginManager, UserMixin, login_user, logout_user, login_required, current_user
from flask_sqlalchemy import SQLAlchemy
from flask_wtf.csrf import CSRFProtect
from werkzeug.security import generate_password_hash, check_password_hash
import qrcode

app = Flask(__name__)
app.config['SECRET_KEY'] = os.getenv('SECRET_KEY', 'dev-only-change-me')
db_url = os.getenv('DATABASE_URL', 'sqlite:///smartattend.db')
if db_url.startswith('postgres://'): db_url = db_url.replace('postgres://', 'postgresql+psycopg://', 1)
elif db_url.startswith('postgresql://'): db_url = db_url.replace('postgresql://', 'postgresql+psycopg://', 1)
app.config['SQLALCHEMY_DATABASE_URI'] = db_url
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['SESSION_COOKIE_HTTPONLY'] = True
app.config['SESSION_COOKIE_SAMESITE'] = 'Lax'
app.config['SESSION_COOKIE_SECURE'] = os.getenv('COOKIE_SECURE') == '1'
app.config['PERMANENT_SESSION_LIFETIME'] = timedelta(days=7)
db = SQLAlchemy(app)
csrf = CSRFProtect(app)
login_manager = LoginManager(app)
login_manager.login_view = 'login'

class User(UserMixin, db.Model):
    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(255), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(20), nullable=False, default='student')
    student_number = db.Column(db.String(40), unique=True, nullable=True)

class TodoList(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    owner_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    name = db.Column(db.String(100), nullable=False)
    items = db.relationship('TodoItem', backref='todo_list', cascade='all, delete-orphan', lazy=True)

class TodoItem(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    list_id = db.Column(db.Integer, db.ForeignKey('todo_list.id'), nullable=False)
    text = db.Column(db.String(500), nullable=False)
    done = db.Column(db.Boolean, default=False, nullable=False)

class Module(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    code = db.Column(db.String(40), unique=True, nullable=False)
    title = db.Column(db.String(150), nullable=False)
    lecturer_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)

class Enrollment(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    student_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    module_id = db.Column(db.Integer, db.ForeignKey('module.id'), nullable=False)
    __table_args__ = (db.UniqueConstraint('student_id', 'module_id'),)

class Session(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    module_id = db.Column(db.Integer, db.ForeignKey('module.id'), nullable=False)
    token = db.Column(db.String(80), unique=True, nullable=False)
    starts_at = db.Column(db.DateTime(timezone=True), nullable=False)
    expires_at = db.Column(db.DateTime(timezone=True), nullable=False)

class Attendance(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    session_id = db.Column(db.Integer, db.ForeignKey('session.id'), nullable=False)
    student_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    recorded_at = db.Column(db.DateTime(timezone=True), nullable=False)
    __table_args__ = (db.UniqueConstraint('session_id', 'student_id'),)

@login_manager.user_loader
def load_user(uid):
    return db.session.get(User, int(uid))

def role_required(*roles):
    def decorator(fn):
        @wraps(fn)
        @login_required
        def wrapper(*args, **kwargs):
            if current_user.role not in roles: abort(403)
            return fn(*args, **kwargs)
        return wrapper
    return decorator

def owned_list(list_id):
    obj = db.session.get(TodoList, list_id)
    if not obj or obj.owner_id != current_user.id: abort(404)
    return obj

def owned_item(item_id):
    item = db.session.get(TodoItem, item_id)
    if not item or item.todo_list.owner_id != current_user.id: abort(404)
    return item

def lecturer_module(module_id):
    module = db.session.get(Module, module_id)
    if not module or (module.lecturer_id != current_user.id and current_user.role != 'admin'): abort(404)
    return module

@app.route('/')
@login_required
def index():
    lists = TodoList.query.filter_by(owner_id=current_user.id).order_by(TodoList.id.desc()).all()
    modules = Module.query.order_by(Module.code).all() if current_user.role == 'admin' else (Module.query.filter_by(lecturer_id=current_user.id).all() if current_user.role == 'lecturer' else [db.session.get(Module, e.module_id) for e in Enrollment.query.filter_by(student_id=current_user.id).all()])
    return render_template('index.html', lists=lists, modules=modules, users=User.query.order_by(User.email).all() if current_user.role == 'admin' else [])

@app.route('/signup', methods=['GET','POST'])
def signup():
    if current_user.is_authenticated: return redirect(url_for('index'))
    if request.method == 'POST':
        email = request.form.get('email','').strip().lower()
        password = request.form.get('password','')
        student_number = request.form.get('student_number','').strip() or None
        if not email or not password: flash('Email and password are required.', 'error')
        elif len(password) < 8: flash('Password must be at least 8 characters.', 'error')
        elif User.query.filter_by(email=email).first(): flash('An account with that email already exists.', 'error')
        elif student_number and User.query.filter_by(student_number=student_number).first(): flash('Student number already registered.', 'error')
        else:
            user = User(email=email, password_hash=generate_password_hash(password), student_number=student_number, role='student')
            db.session.add(user); db.session.commit(); login_user(user, remember=True)
            return redirect(url_for('index'))
    return render_template('auth.html', mode='signup')

@app.route('/login', methods=['GET','POST'])
def login():
    if current_user.is_authenticated: return redirect(url_for('index'))
    if request.method == 'POST':
        email = request.form.get('email','').strip().lower()
        password = request.form.get('password','')
        if not email or not password: flash('Email and password are required.', 'error')
        else:
            user = User.query.filter_by(email=email).first()
            if user and check_password_hash(user.password_hash, password):
                login_user(user, remember=True)
                return redirect(url_for('index'))
            flash('Incorrect email or password.', 'error')
    return render_template('auth.html', mode='login')

@app.post('/logout')
@login_required
def logout():
    logout_user(); return redirect(url_for('login'))

@app.post('/lists')
@login_required
def add_list():
    name = request.form.get('name','').strip()
    if not name or len(name) > 100: flash('Enter a list name (1-100 characters).', 'error')
    else: db.session.add(TodoList(owner_id=current_user.id, name=name)); db.session.commit()
    return redirect(url_for('index'))

@app.post('/lists/<int:list_id>/rename')
@login_required
def rename_list(list_id):
    obj = owned_list(list_id); name = request.form.get('name','').strip()
    if name and len(name) <= 100: obj.name=name; db.session.commit()
    else: flash('Enter a valid list name.', 'error')
    return redirect(url_for('index'))

@app.post('/lists/<int:list_id>/delete')
@login_required
def delete_list(list_id):
    db.session.delete(owned_list(list_id)); db.session.commit(); return redirect(url_for('index'))

@app.post('/lists/<int:list_id>/items')
@login_required
def add_item(list_id):
    obj=owned_list(list_id); text=request.form.get('text','').strip()
    if text and len(text)<=500: db.session.add(TodoItem(list_id=obj.id,text=text)); db.session.commit()
    else: flash('Enter a task (1-500 characters).', 'error')
    return redirect(url_for('index'))

@app.post('/items/<int:item_id>/edit')
@login_required
def edit_item(item_id):
    item=owned_item(item_id); text=request.form.get('text','').strip()
    if text and len(text)<=500: item.text=text; db.session.commit()
    else: flash('Enter valid task text.', 'error')
    return redirect(url_for('index'))

@app.post('/items/<int:item_id>/toggle')
@login_required
def toggle_item(item_id):
    item=owned_item(item_id); item.done=not item.done; db.session.commit(); return redirect(url_for('index'))

@app.post('/items/<int:item_id>/delete')
@login_required
def delete_item(item_id):
    db.session.delete(owned_item(item_id)); db.session.commit(); return redirect(url_for('index'))

@app.post('/admin/users/<int:user_id>/role')
@role_required('admin')
def set_role(user_id):
    user=db.get_or_404(User,user_id); role=request.form.get('role')
    if role not in ('student','lecturer','admin') or user.id==current_user.id: abort(400)
    user.role=role; db.session.commit(); return redirect(url_for('index'))

@app.post('/admin/modules')
@role_required('admin')
def add_module():
    code=request.form.get('code','').strip().upper(); title=request.form.get('title','').strip()
    lecturer=db.session.get(User, request.form.get('lecturer_id',type=int))
    if not code or not title or len(code)>40 or len(title)>150 or not lecturer or lecturer.role!='lecturer' or Module.query.filter_by(code=code).first(): flash('Check module details, code uniqueness and lecturer.', 'error')
    else: db.session.add(Module(code=code,title=title,lecturer_id=lecturer.id)); db.session.commit()
    return redirect(url_for('index'))

@app.post('/admin/enroll')
@role_required('admin')
def enroll():
    student=db.session.get(User,request.form.get('student_id',type=int)); module=db.session.get(Module,request.form.get('module_id',type=int))
    if not student or student.role!='student' or not module: abort(400)
    if not Enrollment.query.filter_by(student_id=student.id,module_id=module.id).first():
        db.session.add(Enrollment(student_id=student.id,module_id=module.id)); db.session.commit()
    return redirect(url_for('index'))

@app.post('/modules/<int:module_id>/sessions')
@role_required('lecturer','admin')
def start_session(module_id):
    lecturer_module(module_id)
    minutes=request.form.get('minutes',type=int) or 5
    minutes=max(1,min(minutes,15)); now=datetime.now(timezone.utc)
    session=Session(module_id=module_id,token=secrets.token_urlsafe(32),starts_at=now,expires_at=now+timedelta(minutes=minutes))
    db.session.add(session); db.session.commit(); return redirect(url_for('session_view',session_id=session.id))

@app.get('/sessions/<int:session_id>')
@role_required('lecturer','admin')
def session_view(session_id):
    session=db.get_or_404(Session,session_id); module=lecturer_module(session.module_id)
    records=db.session.query(Attendance,User).join(User,Attendance.student_id==User.id).filter(Attendance.session_id==session.id).order_by(Attendance.recorded_at.desc()).all()
    return render_template('session.html',session=session,module=module,records=records,now=datetime.now(timezone.utc))

@app.get('/sessions/<int:session_id>/qr')
@role_required('lecturer','admin')
def session_qr(session_id):
    session=db.get_or_404(Session,session_id); lecturer_module(session.module_id)
    if session.expires_at.replace(tzinfo=timezone.utc)<datetime.now(timezone.utc): abort(410)
    image=qrcode.make(url_for('checkin',token=session.token,_external=True)); buf=io.BytesIO(); image.save(buf,format='PNG'); buf.seek(0)
    return send_file(buf,mimetype='image/png')

@app.route('/checkin/<token>',methods=['GET','POST'])
@login_required
def checkin(token):
    session=Session.query.filter_by(token=token).first_or_404()
    if current_user.role!='student': abort(403)
    if session.expires_at.replace(tzinfo=timezone.utc)<datetime.now(timezone.utc): flash('This QR code has expired.', 'error'); return redirect(url_for('index'))
    if not Enrollment.query.filter_by(student_id=current_user.id,module_id=session.module_id).first(): abort(403)
    if Attendance.query.filter_by(session_id=session.id,student_id=current_user.id).first(): flash('Your attendance was already recorded.'); return redirect(url_for('index'))
    if request.method=='POST':
        db.session.add(Attendance(session_id=session.id,student_id=current_user.id,recorded_at=datetime.now(timezone.utc))); db.session.commit()
        flash('Attendance recorded successfully.'); return redirect(url_for('index'))
    return render_template('checkin.html',session=session,module=db.session.get(Module,session.module_id))

@app.get('/modules/<int:module_id>/report')
@role_required('lecturer','admin')
def report(module_id):
    module=lecturer_module(module_id); output=io.StringIO(); writer=csv.writer(output)
    writer.writerow(['Student number','Email','Session date (UTC)','Recorded at (UTC)'])
    rows=db.session.query(Attendance,User,Session).join(User,Attendance.student_id==User.id).join(Session,Attendance.session_id==Session.id).filter(Session.module_id==module.id).order_by(Session.starts_at).all()
    for attendance,user,session in rows: writer.writerow([user.student_number or '',user.email,session.starts_at.isoformat(),attendance.recorded_at.isoformat()])
    return Response(output.getvalue(),mimetype='text/csv',headers={'Content-Disposition':f'attachment; filename="{module.code}-attendance.csv"'})

@app.get('/history')
@role_required('student')
def history():
    enrollments=Enrollment.query.filter_by(student_id=current_user.id).all(); data=[]
    for enrollment in enrollments:
        module=db.session.get(Module,enrollment.module_id)
        total=Session.query.filter_by(module_id=module.id).filter(Session.expires_at<datetime.now(timezone.utc)).count()
        attended=db.session.query(Attendance).join(Session,Attendance.session_id==Session.id).filter(Session.module_id==module.id,Attendance.student_id==current_user.id,Session.expires_at<datetime.now(timezone.utc)).count()
        data.append((module,total,attended,round(attended/total*100) if total else None))
    return render_template('history.html',data=data,threshold=int(os.getenv('ATTENDANCE_THRESHOLD','75')))

with app.app_context(): db.create_all()

if __name__=='__main__': app.run(debug=os.getenv('FLASK_DEBUG')=='1')
