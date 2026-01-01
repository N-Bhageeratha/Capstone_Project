import sqlite3
import json
from datetime import datetime
from pathlib import Path

class Database:
    def __init__(self, db_path):
        self.db_path = db_path
        self.init_database()

    def get_connection(self):
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        return conn

    def init_database(self):
        conn = self.get_connection()
        cursor = conn.cursor()

        cursor.execute('''
            CREATE TABLE IF NOT EXISTS reference_images (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                filename TEXT NOT NULL,
                image_path TEXT NOT NULL,
                uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        ''')

        cursor.execute('''
            CREATE TABLE IF NOT EXISTS videos (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                filename TEXT NOT NULL,
                video_path TEXT NOT NULL,
                reference_id INTEGER NOT NULL,
                status TEXT DEFAULT 'pending',
                uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                processed_at TIMESTAMP,
                FOREIGN KEY (reference_id) REFERENCES reference_images(id)
            )
        ''')

        cursor.execute('''
            CREATE TABLE IF NOT EXISTS detections (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                video_id INTEGER NOT NULL,
                frame_number INTEGER NOT NULL,
                timestamp_seconds REAL NOT NULL,
                date_detected TEXT,
                time_detected TEXT,
                confidence REAL NOT NULL,
                frame_path TEXT NOT NULL,
                bbox_x INTEGER,
                bbox_y INTEGER,
                bbox_w INTEGER,
                bbox_h INTEGER,
                detected_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (video_id) REFERENCES videos(id)
            )
        ''')

        conn.commit()
        conn.close()

    def add_reference_image(self, filename, image_path):
        conn = self.get_connection()
        cursor = conn.cursor()
        cursor.execute(
            'INSERT INTO reference_images (filename, image_path) VALUES (?, ?)',
            (filename, image_path)
        )
        reference_id = cursor.lastrowid
        conn.commit()
        conn.close()
        return reference_id

    def get_reference_image(self, reference_id):
        conn = self.get_connection()
        cursor = conn.cursor()
        cursor.execute('SELECT * FROM reference_images WHERE id = ?', (reference_id,))
        row = cursor.fetchone()
        conn.close()
        return dict(row) if row else None

    def get_all_references(self):
        conn = self.get_connection()
        cursor = conn.cursor()
        cursor.execute('SELECT * FROM reference_images ORDER BY uploaded_at DESC')
        rows = cursor.fetchall()
        conn.close()
        return [dict(row) for row in rows]

    def add_video(self, filename, video_path, reference_id):
        conn = self.get_connection()
        cursor = conn.cursor()
        cursor.execute(
            'INSERT INTO videos (filename, video_path, reference_id, status) VALUES (?, ?, ?, ?)',
            (filename, video_path, reference_id, 'pending')
        )
        video_id = cursor.lastrowid
        conn.commit()
        conn.close()
        return video_id

    def update_video_status(self, video_id, status):
        conn = self.get_connection()
        cursor = conn.cursor()
        cursor.execute(
            'UPDATE videos SET status = ?, processed_at = ? WHERE id = ?',
            (status, datetime.now().isoformat(), video_id)
        )
        conn.commit()
        conn.close()

    def get_all_videos(self):
        conn = self.get_connection()
        cursor = conn.cursor()
        cursor.execute('''
            SELECT v.*, r.filename as reference_filename
            FROM videos v
            LEFT JOIN reference_images r ON v.reference_id = r.id
            ORDER BY v.uploaded_at DESC
        ''')
        rows = cursor.fetchall()
        conn.close()
        return [dict(row) for row in rows]

    def add_detection(self, video_id, frame_number, timestamp_seconds, confidence,
                     frame_path, bbox, date_detected=None, time_detected=None):
        conn = self.get_connection()
        cursor = conn.cursor()
        cursor.execute('''
            INSERT INTO detections
            (video_id, frame_number, timestamp_seconds, date_detected, time_detected,
             confidence, frame_path, bbox_x, bbox_y, bbox_w, bbox_h)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ''', (
            video_id, frame_number, timestamp_seconds, date_detected, time_detected,
            confidence, frame_path, bbox[0], bbox[1], bbox[2], bbox[3]
        ))
        detection_id = cursor.lastrowid
        conn.commit()
        conn.close()
        return detection_id

    def get_detections(self, video_id):
        conn = self.get_connection()
        cursor = conn.cursor()
        cursor.execute('''
            SELECT d.*, v.filename as video_filename, v.video_path
            FROM detections d
            LEFT JOIN videos v ON d.video_id = v.id
            WHERE d.video_id = ?
            ORDER BY d.timestamp_seconds ASC
        ''', (video_id,))
        rows = cursor.fetchall()
        conn.close()
        return [dict(row) for row in rows]

    def get_statistics(self):
        """Get overall statistics"""
        conn = self.get_connection()
        cursor = conn.cursor()
        
        stats = {}
        
        # Total videos
        cursor.execute('SELECT COUNT(*) as count FROM videos')
        stats['total_videos'] = cursor.fetchone()['count']
        
        # Total references
        cursor.execute('SELECT COUNT(*) as count FROM reference_images')
        stats['total_references'] = cursor.fetchone()['count']
        
        # Total detections
        cursor.execute('SELECT COUNT(*) as count FROM detections')
        stats['total_detections'] = cursor.fetchone()['count']
        
        # Completed videos
        cursor.execute('SELECT COUNT(*) as count FROM videos WHERE status = ?', ('completed',))
        stats['completed_videos'] = cursor.fetchone()['count']
        
        # Average confidence
        cursor.execute('SELECT AVG(confidence) as avg FROM detections')
        result = cursor.fetchone()
        stats['avg_confidence'] = result['avg'] if result['avg'] else 0
        
        # Detections by date
        cursor.execute('''
            SELECT date_detected, COUNT(*) as count 
            FROM detections 
            WHERE date_detected IS NOT NULL 
            GROUP BY date_detected 
            ORDER BY date_detected DESC 
            LIMIT 10
        ''')
        stats['detections_by_date'] = [dict(row) for row in cursor.fetchall()]
        
        conn.close()
        return stats

    def delete_video(self, video_id):
        """Delete video and its detections"""
        conn = self.get_connection()
        cursor = conn.cursor()
        cursor.execute('DELETE FROM detections WHERE video_id = ?', (video_id,))
        cursor.execute('DELETE FROM videos WHERE id = ?', (video_id,))
        conn.commit()
        conn.close()

    def delete_reference(self, reference_id):
        """Delete reference image"""
        conn = self.get_connection()
        cursor = conn.cursor()
        cursor.execute('DELETE FROM reference_images WHERE id = ?', (reference_id,))
        conn.commit()
        conn.close()

    def get_video_by_id(self, video_id):
        """Get video by ID"""
        conn = self.get_connection()
        cursor = conn.cursor()
        cursor.execute('''
            SELECT v.*, r.filename as reference_filename
            FROM videos v
            LEFT JOIN reference_images r ON v.reference_id = r.id
            WHERE v.id = ?
        ''', (video_id,))
        row = cursor.fetchone()
        conn.close()
        return dict(row) if row else None

    def search_detections(self, video_id=None, min_confidence=None, date_from=None, date_to=None):
        """Search detections with filters"""
        conn = self.get_connection()
        cursor = conn.cursor()
        
        query = '''
            SELECT d.*, v.filename as video_filename, v.video_path
            FROM detections d
            LEFT JOIN videos v ON d.video_id = v.id
            WHERE 1=1
        '''
        params = []
        
        if video_id:
            query += ' AND d.video_id = ?'
            params.append(video_id)
        
        if min_confidence:
            query += ' AND d.confidence >= ?'
            params.append(min_confidence)
        
        if date_from:
            query += ' AND d.date_detected >= ?'
            params.append(date_from)
        
        if date_to:
            query += ' AND d.date_detected <= ?'
            params.append(date_to)
        
        query += ' ORDER BY d.timestamp_seconds ASC'
        
        cursor.execute(query, params)
        rows = cursor.fetchall()
        conn.close()
        return [dict(row) for row in rows]
